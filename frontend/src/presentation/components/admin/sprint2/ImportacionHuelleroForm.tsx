'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import type {
  ImportacionFilaInput,
  ImportacionMarcacionesResponse,
} from '../../../../domain/models/sprint2';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { limaTodayKey } from '../../../../infrastructure/mocks/sprint2/attendanceEngine';
import { isSupabaseConfigured } from '../../../../infrastructure/supabase/client';
import { supabaseModuleRepository } from '../../../../infrastructure/repositories/SupabaseModuleRepository';

const MAPPING_STORAGE_KEY = 'simon-csv-mapping-v1';

interface ColumnMapping {
  codigo: string;
  nombre: string;
  fecha: string;
  hora: string; // puede ser igual a fecha si vienen juntas
}

function parseCsvLines(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const splitLine = (line: string) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''));

  const headers = splitLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

function splitDateTimeCell(val: string): { fecha: string; hora: string } {
  const trimmed = val.trim();
  const [datePart = '', timePart = ''] = trimmed.split(/[\sT]+/);
  // Soporta DD/MM/YYYY -> YYYY-MM-DD
  let fecha = datePart;
  const dmy = datePart.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    fecha = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return { fecha, hora: timePart };
}

export function ImportacionHuelleroForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, importMarcaciones, refreshFromRemote } = useSimonModuleStore();
  const [isImporting, setIsImporting] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    codigo: '',
    nombre: '',
    fecha: '',
    hora: '',
  });
  const [lastResult, setLastResult] = useState<ImportacionMarcacionesResponse | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MAPPING_STORAGE_KEY);
      if (saved) setMapping(JSON.parse(saved) as ColumnMapping);
    } catch {
      // ignore
    }
  }, []);

  const loadCsvContent = (name: string, content: string) => {
    const parsed = parseCsvLines(content);
    setFileName(name);
    setHeaders(parsed.headers);
    setRawRows(parsed.rows);
    setLastResult(null);

    if (parsed.headers.length > 0) {
      setMapping((prev) => {
        const findCol = (savedVal: string, regex: RegExp) =>
          parsed.headers.includes(savedVal)
            ? savedVal
            : (parsed.headers.find((h) => regex.test(h)) ?? parsed.headers[0] ?? '');
        return {
          codigo: findCol(prev.codigo, /cod|id|enno|num/i),
          nombre: findCol(prev.nombre, /nom|name|pers/i),
          fecha: findCol(prev.fecha, /fecha|date/i),
          hora: findCol(prev.hora, /hora|time/i),
        };
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      loadCsvContent(file.name, String(reader.result ?? ''));
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    const today = limaTodayKey();
    const sample = [
      'codigo,nombre,fecha,hora',
      `101,RAMOS/LUIS,${today},08:34:12`,
      `102,PAREDES/MATEO,${today},08:42:05`,
      `201,TORRES/ANA,${today},08:53:00`,
      `399,GOMEZ/CARLA,${today},08:48:10`,
    ].join('\n');
    loadCsvContent(`huellero_muestra_${today}.csv`, sample);
  };

  const mappedRows: ImportacionFilaInput[] = useMemo(() => {
    return rawRows.map((row) => {
      const codigo = row[mapping.codigo] ?? '';
      const nombre = row[mapping.nombre] ?? '';
      if (mapping.fecha === mapping.hora) {
        const split = splitDateTimeCell(row[mapping.fecha] ?? '');
        return { codigo, nombre, fecha: split.fecha, hora: split.hora };
      }
      const splitFecha = splitDateTimeCell(row[mapping.fecha] ?? '');
      return {
        codigo,
        nombre,
        fecha: splitFecha.fecha,
        hora: row[mapping.hora] ?? '',
      };
    });
  }, [rawRows, mapping]);

  const handleImport = async () => {
    if (!mappedRows.length || isImporting) return;
    try {
      window.localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(mapping));
    } catch {
      // ignore
    }
    const archiveName = fileName || 'importacion.csv';
    if (isSupabaseConfigured) {
      setIsImporting(true);
      try {
        const remoteRes = await supabaseModuleRepository.importarMarcaciones(
          archiveName,
          mappedRows,
        );
        if (remoteRes) {
          setLastResult(remoteRes);
          refreshFromRemote();
          onNotify(
            `Importación lista en RP-TECH: ${remoteRes.insertadas} insertadas, ${remoteRes.repetidas} repetidas, ${remoteRes.personas_nuevas} nuevas por revisar`,
          );
          return;
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al importar marcaciones';
        onNotify(`Error al importar en RP-TECH: ${msg}`);
        return;
      } finally {
        setIsImporting(false);
      }
    }
    const res = importMarcaciones(archiveName, mappedRows);
    setLastResult(res);
    onNotify(
      `Importación lista: ${res.insertadas} insertadas, ${res.repetidas} repetidas, ${res.personas_nuevas} nuevas por revisar`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <FileSpreadsheet className="h-4 w-4 text-[#E6007E]" />
              Importar Archivo del Huellero (CSV)
            </h2>
            <p className="text-xs text-slate-500">
              Guarda sin duplicados y crea automáticamente como &quot;Por revisar&quot; a códigos
              nuevos. El mapeo de columnas se recuerda.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E6007E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C9006E]">
              <Upload className="h-4 w-4" />
              <span>Subir CSV</span>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Cargar CSV de prueba
            </button>
          </div>
        </div>

        {headers.length > 0 && (
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-end gap-3 text-xs">
              {(['codigo', 'nombre', 'fecha', 'hora'] as const).map((field) => (
                <div key={field}>
                  <label className="mb-1 block font-bold capitalize text-slate-600">
                    Columna {field}
                  </label>
                  <select
                    value={mapping[field]}
                    onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              <button
                type="button"
                onClick={handleImport}
                className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
              >
                Importar ({mappedRows.length} filas)
              </button>
            </div>

            {/* Preview first 20 rows */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <div className="bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-600">
                Vista previa (primeras {Math.min(20, mappedRows.length)} filas de{' '}
                {mappedRows.length}) — {fileName}
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-t border-slate-200 bg-white text-[11px] font-extrabold text-slate-600">
                    <th className="px-2 py-1.5">#</th>
                    <th className="px-2 py-1.5">Código</th>
                    <th className="px-2 py-1.5">Nombre huellero</th>
                    <th className="px-2 py-1.5">Fecha</th>
                    <th className="px-2 py-1.5">Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {mappedRows.slice(0, 20).map((r, idx) => (
                    <tr key={idx} className="border-t border-slate-100">
                      <td className="px-2 py-1 font-mono text-slate-400">{idx + 1}</td>
                      <td className="px-2 py-1 font-mono font-bold">{r.codigo}</td>
                      <td className="px-2 py-1 font-semibold">{r.nombre}</td>
                      <td className="px-2 py-1 font-mono">{r.fecha}</td>
                      <td className="px-2 py-1 font-mono">{r.hora}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {lastResult && (
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <span>Insertadas: {lastResult.insertadas}</span>
            <span>Repetidas omitidas: {lastResult.repetidas}</span>
            <span>Personas nuevas (por revisar): {lastResult.personas_nuevas}</span>
            {lastResult.errores.length > 0 && (
              <span className="text-red-700">Errores: {lastResult.errores.length}</span>
            )}
          </div>
        )}
      </div>

      {/* Historial de importaciones */}
      {dataset.importaciones.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-2 text-sm font-extrabold text-slate-900">
            Historial de lotes importados
          </h3>
          <div className="space-y-1.5 text-xs">
            {dataset.importaciones.map((imp) => (
              <div
                key={imp.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <span className="font-bold text-slate-900">{imp.archivo}</span>
                <span className="font-mono text-slate-600">
                  +{imp.insertadas} insertadas · {imp.repetidas} repetidas · {imp.personas_nuevas}{' '}
                  nuevas
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
