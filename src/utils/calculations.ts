import { FuelRecord, ComputedFuelRecord, ServiceStatus, AppData } from '../types';

export const MESES_NOMBRES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

export const MESES_COMPLETOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export function formatNumber(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return '0';
  return new Intl.NumberFormat('es-MX').format(num);
}

export function formatCurrency(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return '$0.00';
  return '$' + new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const monthIdx = parseInt(parts[1], 10) - 1;
    const monthName = MESES_NOMBRES[monthIdx] || parts[1];
    return `${parts[2]}-${monthName}-${parts[0].substring(2)}`;
  }
  return dateStr;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateContinuousConsumption(
  chronoFuels: FuelRecord[],
  tankThreshold: number = 38
): ComputedFuelRecord[] {
  if (!chronoFuels || chronoFuels.length === 0) return [];

  return chronoFuels.map((fuel, index) => {
    const isFullTank = fuel.liters >= tankThreshold;

    if (index === 0) {
      return {
        ...fuel,
        calculatedConsumption: null,
        kmDiff: 0,
        isFullTank
      };
    }

    const kmDiff = fuel.odometer - chronoFuels[index - 1].odometer;
    const totalKmFromStart = fuel.odometer - chronoFuels[0].odometer;

    let totalLitersToThisPoint = 0;
    for (let i = 0; i < index; i++) {
      totalLitersToThisPoint += chronoFuels[i].liters;
    }

    let calculatedConsumption: number | null = null;
    if (totalKmFromStart > 0 && totalLitersToThisPoint > 0) {
      calculatedConsumption = totalKmFromStart / totalLitersToThisPoint;
    }

    return {
      ...fuel,
      kmDiff,
      calculatedConsumption,
      isFullTank
    };
  });
}

export function getStatusProps(val: number | null) {
  if (val === null || val === undefined) {
    return {
      class: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
      badgeClass: 'badge-none',
      icon: '🔵',
      label: 'Inicial'
    };
  }
  if (val >= 10.0) {
    return {
      class: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      badgeClass: 'badge-good',
      icon: '🟢',
      label: 'Excelente'
    };
  }
  if (val >= 8.5) {
    return {
      class: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      badgeClass: 'badge-warn',
      icon: '🔸',
      label: 'Regular'
    };
  }
  return {
    class: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
    badgeClass: 'badge-bad',
    icon: '🔴',
    label: 'Alto consumo'
  };
}

export function getServiceStatus(serviceOdometer: number, currentOdometer: number): ServiceStatus {
  const diff = serviceOdometer - currentOdometer;

  if (diff > 1000) {
    return {
      color: 'green',
      emoji: '🟢',
      message: `A ${formatNumber(diff)} km`,
      status: 'ok',
      badgeClass: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800',
      remaining: diff
    };
  } else if (diff > 500) {
    return {
      color: 'yellow',
      emoji: '🟡',
      message: `¡A ${formatNumber(diff)} km! Agenda ya`,
      status: 'warning',
      badgeClass: 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800',
      remaining: diff
    };
  } else {
    const msg = diff > 0 ? `¡A ${formatNumber(diff)} km! URGENTE` : '¡VENCIDO!';
    return {
      color: 'red',
      emoji: '🔴',
      message: msg,
      status: 'danger',
      badgeClass: 'bg-rose-100 dark:bg-rose-900/60 text-rose-900 dark:text-rose-200 border border-rose-300 dark:border-rose-800',
      remaining: diff
    };
  }
}

export function exportDataToCSV(fuels: FuelRecord[], carName: string): string {
  const headers = ['Fecha', 'Odometro_km', 'Litros', 'Precio_por_Litro', 'Costo_Total', 'Tipo_Carga'];
  const rows = fuels.map(f => [
    f.date,
    f.odometer,
    f.liters,
    f.pricePerLiter,
    f.totalCost.toFixed(2),
    f.liters >= 38 ? 'Lleno' : 'Parcial'
  ]);
  
  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  return csvContent;
}

export const NISSAN_MARCH_BACKUP: AppData = {
  carName: 'Nissan March',
  manualOdometer: null,
  tankCapacityThreshold: 38,
  fuels: [
    { date: '2026-05-01', odometer: 175687, liters: 28.77, pricePerLiter: 23.85, totalCost: 686.16, id: '1' },
    { date: '2026-05-05', odometer: 176098, liters: 38, pricePerLiter: 23.95, totalCost: 910.10, id: '2' },
    { date: '2026-05-11', odometer: 176518, liters: 38, pricePerLiter: 23.20, totalCost: 881.60, id: '3' },
    { date: '2026-05-16', odometer: 176715, liters: 17.73, pricePerLiter: 23.49, totalCost: 416.48, id: '4' },
    { date: '2026-05-22', odometer: 177120, liters: 35, pricePerLiter: 23.66, totalCost: 828.10, id: '5' },
    { date: '2026-05-30', odometer: 177485, liters: 38, pricePerLiter: 23.95, totalCost: 910.10, id: '6' },
    { date: '2026-06-05', odometer: 177897, liters: 38, pricePerLiter: 23.85, totalCost: 906.30, id: '7' },
    { date: '2026-06-10', odometer: 178284, liters: 38, pricePerLiter: 23.65, totalCost: 898.70, id: '8' },
    { date: '2026-06-18', odometer: 178678, liters: 38, pricePerLiter: 23.29, totalCost: 885.02, id: '9' },
    { date: '2026-06-23', odometer: 178922, liters: 35, pricePerLiter: 23.29, totalCost: 815.15, id: '10' },
    { date: '2026-06-28', odometer: 179308, liters: 38, pricePerLiter: 23.66, totalCost: 899.08, id: '11' },
    { date: '2026-07-06', odometer: 179652, liters: 15, pricePerLiter: 23.66, totalCost: 354.90, id: '12' },
    { date: '2026-07-09', odometer: 179787, liters: 30, pricePerLiter: 23.66, totalCost: 709.80, id: '13' },
    { date: '2026-07-13', odometer: 180042, liters: 34, pricePerLiter: 23.45, totalCost: 797.30, id: 'f_1783954589010' },
    { date: '2026-07-19', odometer: 180473, liters: 38, pricePerLiter: 23.66, totalCost: 899.08, id: 'f_1784439786560' },
    { date: '2026-07-25', odometer: 180876, liters: 38, pricePerLiter: 23.09, totalCost: 877.42, id: 'f_1784989028542' },
    { date: '2026-07-30', odometer: 181234, liters: 38, pricePerLiter: 23.29, totalCost: 885.02, id: 'f_1785420343769' },
    { date: '2026-07-30', odometer: 181709, liters: 38, pricePerLiter: 23.99, totalCost: 911.62, id: 'f_1785475586171' },
    { date: '2026-08-02', odometer: 181922, liters: 25, pricePerLiter: 22.99, totalCost: 574.75, id: 'f_1785692359734' },
    { date: '2026-08-03', odometer: 182408, liters: 20, pricePerLiter: 23.69, totalCost: 473.80, id: 'f_1785946697523' },
    { date: '2026-08-07', odometer: 182629, liters: 35, pricePerLiter: 23.45, totalCost: 820.75, id: 'fuel_1786342100111_a1b2' },
    { date: '2026-08-13', odometer: 183003, liters: 38, pricePerLiter: 23.79, totalCost: 904.02, id: 'fuel_1786860500222_c3d4' },
    { date: '2026-08-19', odometer: 183412, liters: 30, pricePerLiter: 23.35, totalCost: 700.50, id: 'fuel_1787378900333_e5f6' },
    { date: '2026-08-25', odometer: 183730, liters: 38, pricePerLiter: 23.62, totalCost: 897.56, id: 'fuel_1787897300444_g7h8' },
    { date: '2026-08-31', odometer: 184136, liters: 25, pricePerLiter: 23.19, totalCost: 579.75, id: 'fuel_1788415700555_i9j0' },
    { date: '2026-09-05', odometer: 184407, liters: 38, pricePerLiter: 23.89, totalCost: 907.82, id: 'fuel_1788847700666_k1l2' },
    { date: '2026-09-11', odometer: 184821, liters: 34, pricePerLiter: 23.54, totalCost: 800.36, id: 'fuel_1789366100777_m3n4' },
    { date: '2026-09-17', odometer: 185184, liters: 38, pricePerLiter: 23.41, totalCost: 889.58, id: 'fuel_1789884500888_o5p6' },
    { date: '2026-09-23', odometer: 185591, liters: 28, pricePerLiter: 23.72, totalCost: 664.16, id: 'fuel_1790402900999_q7r8' },
    { date: '2026-09-28', odometer: 185887, liters: 36, pricePerLiter: 23.28, totalCost: 838.08, id: 'fuel_1790834901010_s9t0' },
    { date: '2026-10-05', odometer: 186272, liters: 27, pricePerLiter: 23.58, totalCost: 636.66, id: 'fuel_1791439701121_u1v2' },
    { date: '2026-10-11', odometer: 186558, liters: 25, pricePerLiter: 23.66, totalCost: 591.50, id: 'fuel_1791776015599_j7uw' },
    { date: '2026-10-16', odometer: 186727, liters: 15, pricePerLiter: 23.67, totalCost: 355.05, id: 'fuel_1792193788092_hqkw' },
    { date: '2026-10-21', odometer: 186988, liters: 20, pricePerLiter: 23.39, totalCost: 467.80, id: 'fuel_1792637309021_85ic' },
    { date: '2026-10-24', odometer: 187062, liters: 15, pricePerLiter: 23.67, totalCost: 355.05, id: 'fuel_1792870621951_z3sa' },
    { date: '2026-10-28', odometer: 187309, liters: 20, pricePerLiter: 23.99, totalCost: 479.80, id: 'fuel_1793231260356_ljjd' },
    { date: '2026-10-31', odometer: 187549, liters: 20, pricePerLiter: 23.66, totalCost: 473.20, id: 'fuel_1793500758676_gh5y' },
    { date: '2026-11-03', odometer: 187684, liters: 20, pricePerLiter: 23.67, totalCost: 473.40, id: 'fuel_1793750355797_z32q' },
    { date: '2026-11-06', odometer: 187901, liters: 30, pricePerLiter: 23.99, totalCost: 719.70, id: 'fuel_1794012545594_rech' },
    { date: '2026-11-13', odometer: 188017, liters: 25, pricePerLiter: 23.66, totalCost: 591.50, id: 'fuel_1794618169894_y1by' },
    { date: '2026-11-16', odometer: 188442, liters: 25, pricePerLiter: 23.25, totalCost: 581.25, id: 'fuel_1794872783247_rlx8' },
    { date: '2026-11-20', odometer: 188672, liters: 30, pricePerLiter: 23.67, totalCost: 710.10, id: 'fuel_1795231109377_yhon' },
    { date: '2026-11-26', odometer: 188955, liters: 38, pricePerLiter: 23.25, totalCost: 883.50, id: 'fuel_1795737522359_n6hc' },
  ],
  services: [
    {
      id: 's_1784934918792',
      type: 'Cambio de aceite',
      serviceOdometer: 181510,
      date: '2026-05-11',
      cost: 5720,
      completed: true,
      completedDate: '2026-10-20',
      completedOdometer: 186882,
    },
    {
      id: 'srv_1793231480499_imv6',
      type: 'Cambio de aceite',
      serviceOdometer: 191882,
      date: '2026-10-28',
      completed: false,
    },
    {
      id: 'srv_1793231515775_2oue',
      type: 'Afinación de motor',
      serviceOdometer: 201882,
      date: '2026-10-28',
      completed: false,
    },
  ],
};

export function mergeAppData(current: AppData, incoming: AppData): AppData {
  const mergedFuels = [...current.fuels];
  const seenIds = new Set(current.fuels.map((f) => f.id));
  const seenKeys = new Set(current.fuels.map((f) => `${f.date}|${f.odometer}`));

  for (const f of incoming.fuels) {
    const key = `${f.date}|${f.odometer}`;
    if (!seenIds.has(f.id) && !seenKeys.has(key)) {
      mergedFuels.push(f);
      seenIds.add(f.id);
      seenKeys.add(key);
    }
  }

  mergedFuels.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.odometer - b.odometer
  );

  const serviceMap = new Map(current.services.map((s) => [s.id, s]));
  for (const s of incoming.services) {
    const existing = serviceMap.get(s.id);
    if (!existing) {
      serviceMap.set(s.id, s);
    } else if (!existing.completed && s.completed) {
      serviceMap.set(s.id, { ...existing, ...s });
    }
  }

  return {
    carName: current.carName || incoming.carName,
    manualOdometer: current.manualOdometer !== null ? current.manualOdometer : incoming.manualOdometer,
    tankCapacityThreshold: current.tankCapacityThreshold || incoming.tankCapacityThreshold,
    fuels: mergedFuels,
    services: Array.from(serviceMap.values()),
  };
}

export function normalizeAppData(parsed: any): AppData {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El formato del JSON no es válido.');
  }

  const rawFuels = Array.isArray(parsed) ? parsed : parsed.fuels;
  const rawServices = Array.isArray(parsed) ? [] : parsed.services;

  if (!Array.isArray(rawFuels) && !Array.isArray(rawServices)) {
    throw new Error('El archivo seleccionado no contiene registros válidos de GasApp.');
  }

  const carName = typeof parsed.carName === 'string' && parsed.carName.trim() ? parsed.carName : 'Nissan March';
  const manualOdometer = typeof parsed.manualOdometer === 'number' ? parsed.manualOdometer : null;
  const tankCapacityThreshold = typeof parsed.tankCapacityThreshold === 'number' ? parsed.tankCapacityThreshold : 38;

  const fuels = Array.isArray(rawFuels)
    ? rawFuels.map((f: any, idx: number) => {
        const liters = Number(f.liters || 0);
        const pricePerLiter = Number(f.pricePerLiter || 0);
        const totalCost = Number(f.totalCost || (liters * pricePerLiter));
        return {
          id: String(f.id ?? `f_${Date.now()}_${idx}`),
          date: String(f.date || getTodayDateString()),
          odometer: Number(f.odometer || 0),
          liters,
          pricePerLiter,
          totalCost: Number(totalCost.toFixed(2)),
          notes: f.notes ? String(f.notes) : undefined,
          gasStation: f.gasStation ? String(f.gasStation) : undefined,
        };
      })
    : [];

  const services = Array.isArray(parsed.services)
    ? parsed.services.map((s: any, idx: number) => ({
        id: String(s.id ?? `s_${Date.now()}_${idx}`),
        type: String(s.type || 'Mantenimiento'),
        serviceOdometer: Number(s.serviceOdometer || 0),
        date: String(s.date || getTodayDateString()),
        cost: s.cost !== undefined ? Number(s.cost) : undefined,
        notes: s.notes ? String(s.notes) : undefined,
        completed: Boolean(s.completed),
        completedDate: s.completedDate ? String(s.completedDate) : undefined,
        completedOdometer: s.completedOdometer !== undefined ? Number(s.completedOdometer) : undefined,
      }))
    : [];

  return {
    carName,
    manualOdometer,
    tankCapacityThreshold,
    fuels,
    services,
  };
}
