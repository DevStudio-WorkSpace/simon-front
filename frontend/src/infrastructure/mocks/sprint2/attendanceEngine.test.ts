import { describe, expect, it } from 'vitest';
import {
  cleanClientName,
  computePersonDayAttendance,
  computeRankingMes,
  computeVistaProgramacion,
  computeVistaPuntualidadMes,
  computeVistaPuntualidadSemana,
  formatTardinessMinutes,
  formatTimeInput24h,
  runImportacionMarcaciones,
} from './attendanceEngine';
import { buildInitialSprint2Dataset } from './fixtures';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';

describe('Motor de asistencia y vistas Sprint 2 (Contrato v1)', () => {
  it('cumple casos límite de tardanza: 08:50:59 a tiempo y 08:51:00 es +6 min', () => {
    const ds = buildInitialSprint2Dataset('2026-12-04');
    const person = ds.personas[0];
    ds.marcaciones = [
      {
        id: 'm1',
        persona_id: person.id,
        fecha: '2026-12-01',
        hora: '08:50:59',
        origen: 'huellero',
        importacion_id: null,
      },
      {
        id: 'm2',
        persona_id: person.id,
        fecha: '2026-12-02',
        hora: '08:51:00',
        origen: 'huellero',
        importacion_id: null,
      },
      {
        id: 'm3',
        persona_id: person.id,
        fecha: '2026-12-03',
        hora: '10:08:00',
        origen: 'huellero',
        importacion_id: null,
      },
    ];
    ds.novedades = [];

    const r1 = computePersonDayAttendance(person, '2026-12-01', ds, '2026-12-04', '10:00:00');
    const r2 = computePersonDayAttendance(person, '2026-12-02', ds, '2026-12-04', '10:00:00');
    const r3 = computePersonDayAttendance(person, '2026-12-03', ds, '2026-12-04', '10:00:00');

    expect(r1?.estado).toBe('a_tiempo');
    expect(r2?.estado).toBe('tardanza');
    expect(r2?.minutos).toBe(1);
    expect(r3?.estado).toBe('tardanza');
    expect(r3?.minutos).toBe(78);
  });

  it('respeta jerarquía de novedades: vacaciones manda sobre marcación y marcación manda sobre falta con aviso', () => {
    const ds = buildInitialSprint2Dataset('2026-12-04');
    const person = ds.personas[0];
    ds.marcaciones = [
      {
        id: 'm1',
        persona_id: person.id,
        fecha: '2026-12-01',
        hora: '09:30:00',
        origen: 'huellero',
        importacion_id: null,
      },
      {
        id: 'm2',
        persona_id: person.id,
        fecha: '2026-12-02',
        hora: '08:47:00',
        origen: 'huellero',
        importacion_id: null,
      },
    ];
    ds.novedades = [
      {
        id: 'n1',
        persona_id: person.id,
        tipo: 'vacaciones',
        desde: '2026-12-01',
        hasta: '2026-12-01',
        hora_llegada: null,
        hora_limite: null,
      },
      {
        id: 'n2',
        persona_id: person.id,
        tipo: 'falta',
        desde: '2026-12-02',
        hasta: '2026-12-02',
        hora_llegada: null,
        hora_limite: null,
      },
    ];

    const vac = computePersonDayAttendance(person, '2026-12-01', ds, '2026-12-04', '10:00:00');
    const faltaWithPunch = computePersonDayAttendance(
      person,
      '2026-12-02',
      ds,
      '2026-12-04',
      '10:00:00',
    );

    expect(vac?.estado).toBe('no_aplica');
    expect(vac?.motivo).toBe('Vacaciones');
    expect(faltaWithPunch?.estado).toBe('a_tiempo');
    expect(faltaWithPunch?.contradiccion_falta).toBe(true);
  });

  it('cicla el check de 3 estados en /admin: Verde -> Amarillo -> Blanco', () => {
    const store = useSimonModuleStore.getState();
    store.resetDataset();
    const personId = 'per-01';
    const testDate = '2026-12-04';

    // Limpiar marcaciones del día
    store.setManualPunch(personId, testDate, null);
    useSimonModuleStore.setState((s) => ({
      dataset: {
        ...s.dataset,
        marcaciones: s.dataset.marcaciones.filter(
          (m) => !(m.persona_id === personId && m.fecha === testDate),
        ),
      },
    }));

    // 1er clic -> Verde (a_tiempo)
    useSimonModuleStore.getState().cycleQuickAttendanceCheck(personId, testDate);
    let ds = useSimonModuleStore.getState().dataset;
    let att = computePersonDayAttendance(
      ds.personas.find((p) => p.id === personId)!,
      testDate,
      ds,
      testDate,
      '10:00:00',
    );
    expect(att?.estado).toBe('a_tiempo');

    // 2do clic -> Amarillo (tardanza)
    useSimonModuleStore.getState().cycleQuickAttendanceCheck(personId, testDate);
    ds = useSimonModuleStore.getState().dataset;
    att = computePersonDayAttendance(
      ds.personas.find((p) => p.id === personId)!,
      testDate,
      ds,
      testDate,
      '10:00:00',
    );
    expect(att?.estado).toBe('tardanza');

    // 3er clic -> Blanco (sin_registro)
    useSimonModuleStore.getState().cycleQuickAttendanceCheck(personId, testDate);
    ds = useSimonModuleStore.getState().dataset;
    att = computePersonDayAttendance(
      ds.personas.find((p) => p.id === personId)!,
      testDate,
      ds,
      testDate,
      '10:00:00',
    );
    expect(att?.estado).toBe('sin_registro');
  });

  it('importa marcaciones sin duplicados y crea personas nuevas como por_revisar', () => {
    const ds = buildInitialSprint2Dataset('2026-12-04');
    const filas = [
      { codigo: '101', nombre: 'RAMOS/LUIS', fecha: '2026-12-04', hora: '08:30:00' },
      { codigo: '999', nombre: 'PEREZ/JUAN', fecha: '2026-12-04', hora: '08:40:00' },
    ];

    const first = runImportacionMarcaciones('test.csv', filas, ds);
    expect(first.result.insertadas).toBe(2);
    expect(first.result.personas_nuevas).toBe(1);
    const created = first.nextDataset.personas.find((p) => p.codigo_huellero === '999');
    expect(created?.estado).toBe('por_revisar');
    expect(created?.nombre_mostrar).toBe('Juan Perez');

    // Re-importar mismo archivo -> 0 insertadas, 2 repetidas
    const second = runImportacionMarcaciones('test.csv', filas, first.nextDataset);
    expect(second.result.insertadas).toBe(0);
    expect(second.result.repetidas).toBe(2);

    // Persona por_revisar no aparece en vistas de TV
    const week = computeVistaPuntualidadSemana(second.nextDataset, '2026-11-30', '2026-12-04');
    expect(week.personas.some((p) => p.persona_id === created?.id)).toBe(false);
  });

  it('limpia formas societarias y ordena programación correctamente', () => {
    expect(cleanClientName('Textiles Andinos S.A.C.')).toBe('Textiles Andinos');
    expect(cleanClientName('Gráfica Horizonte E.I.R.L.')).toBe('Gráfica Horizonte');

    const ds = buildInitialSprint2Dataset('2026-12-04');
    const prog = computeVistaProgramacion(ds, '2026-12-04');
    expect(prog.servicios[0].prioridad).toBe('urgente');
    expect(prog.servicios[prog.servicios.length - 1].estado).toBe('terminado');
    expect(prog.indicadores.por_llamar).toBe(3);

    const mes = computeVistaPuntualidadMes(ds, 2026, 11, '2026-12-04');
    expect(mes.semanas).toHaveLength(5);
    expect(mes.semanas[0].desde).toBe('2026-11-02');
    expect(mes.semanas[mes.semanas.length - 1].hasta).toBe('2026-11-30');
    expect(mes.periodo).toBe('cerrado');

    const mesActual = computeVistaPuntualidadMes(ds, undefined, undefined, '2026-12-05');
    expect(mesActual.anio).toBe(2026);
    expect(mesActual.mes).toBe(12);
    expect(mesActual.semanas[0].desde).toBe('2026-12-01');
    expect(mesActual.semanas[mesActual.semanas.length - 1].hasta).toBe('2026-12-31');
    expect(mesActual.periodo).toBe('parcial');
  });

  it('formatea entradas de hora 24h con padStart/padEnd (9:20 -> 09:20, 9:2 -> 09:20)', () => {
    expect(formatTimeInput24h('9:20')).toBe('09:20');
    expect(formatTimeInput24h('9:2')).toBe('09:20');
    expect(formatTimeInput24h('8:05')).toBe('08:05');
    expect(formatTimeInput24h('14:3')).toBe('14:30');
    expect(formatTimeInput24h('25:00')).toBeNull();
    expect(formatTardinessMinutes(66)).toBe('1 hora y 6 minutos');
    expect(formatTardinessMinutes(66, true)).toBe('1h 6m');
    expect(formatTardinessMinutes(60)).toBe('1 hora');
    expect(formatTardinessMinutes(12)).toBe('12 min');
  });

  it('calcula el ranking mensual real (puntualidad, asistencia y servicios sin reapertura) y devuelve solo el top 3', () => {
    const ds = buildInitialSprint2Dataset('2026-12-07');
    const [p1, p2, p3, p4] = ds.personas;
    ds.marcaciones = [
      // p1: 1 día a tiempo (+10 punt, +10 asist) = 20
      {
        id: 'r1',
        persona_id: p1.id,
        fecha: '2026-12-07',
        hora: '08:48:00',
        origen: 'manual',
        importacion_id: null,
      },
      // p2: 1 día tarde (+5 punt, +10 asist) = 15 + 2 servicios terminados (+40) = 55
      {
        id: 'r2',
        persona_id: p2.id,
        fecha: '2026-12-07',
        hora: '09:05:00',
        origen: 'manual',
        importacion_id: null,
      },
      // p3: 1 día a tiempo (+10 punt, +10 asist) + 1 servicio terminado (+20) = 40
      {
        id: 'r3',
        persona_id: p3.id,
        fecha: '2026-12-07',
        hora: '08:45:00',
        origen: 'manual',
        importacion_id: null,
      },
    ];
    ds.novedades = [
      // p4: falta (0 pts)
      {
        id: 'nf1',
        persona_id: p4.id,
        tipo: 'falta',
        desde: '2026-12-07',
        hasta: '2026-12-07',
        hora_llegada: null,
        hora_limite: null,
      },
    ];

    const ranking = computeRankingMes(
      ds,
      [
        { technicianName: p2.nombre_mostrar, state: 'terminado', serviceDate: '2026-12-07' },
        { technicianName: p2.nombre_corto, state: 'terminado', serviceDate: '2026-12-05' },
        // Reaperturado: no suma los 20 puntos
        {
          technicianName: p2.nombre_mostrar,
          state: 'terminado',
          serviceDate: '2026-12-06',
          reopened: true,
        },
        // Vuelto a abrir (estado != terminado): no suma
        { technicianName: p1.nombre_mostrar, state: 'programado', serviceDate: '2026-12-07' },
        { technicianName: p3.nombre_mostrar, state: 'terminado', serviceDate: '2026-12-07' },
      ],
      '2026-12-07',
      '12:00:00',
    );

    expect(ranking.monthName).toBe('Diciembre');
    expect(ranking.contributors).toHaveLength(3);
    expect(ranking.contributors[0].technicianName).toBe(p2.nombre_mostrar);
    expect(ranking.contributors[0].totalPoints).toBe(55);
    expect(ranking.contributors[0].breakdown).toEqual({
      punctuality: 5,
      attendance: 10,
      training: 0,
      services: 40,
    });
    expect(ranking.contributors[1].technicianName).toBe(p3.nombre_mostrar);
    expect(ranking.contributors[1].totalPoints).toBe(40);
    expect(ranking.contributors[2].technicianName).toBe(p1.nombre_mostrar);
    expect(ranking.contributors[2].totalPoints).toBe(20);
  });
});
