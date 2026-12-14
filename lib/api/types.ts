export interface WeerLive {
  dateutc?: string;
  date_tracked?: string;
  temp_c?: number;
  /** Ecowitt kanaal 2 (bijv. WH25 slaapkamer), niet de bliksemsensor */
  temp2_c?: number;
  humidity2?: number | string;
  tempin_c?: number;
  gevoelstemperatuur?: number | string;
  /** Hitte-index (°C) bij warm + vochtig weer; vanaf ca. 27 °C. */
  hitte_index_c?: number | string;
  temp_min_c?: number | string;
  temp_max_c?: number | string;
  /** Tijdstip (HH:MM, Amsterdam) van de dag-minimumtemperatuur. */
  temp_min_time?: string | null;
  /** Tijdstip (HH:MM, Amsterdam) van de dag-maximumtemperatuur. */
  temp_max_time?: string | null;
  /** Kalenderdag (YYYY-MM-DD, Amsterdam) waarop temp_min/max gelden. */
  temp_minmax_date?: string;
  dauwpunt?: number | string;
  /** Vapor pressure deficit (kPa), nieuwere firmware */
  vpd?: number | string;
  humidity?: number | string;
  humidityin?: number | string;
  winddir?: number;
  winddir_avg10m?: number | string;
  windspeed_kmh?: number;
  windspd_avg10m_kmh?: number;
  windgust_kmh?: number;
  maxdailygust_kmh?: number;
  /** Tijdstip (HH:MM, Amsterdam) van de hoogste daggust; GW1100 stuurt geen tijd. */
  maxdailygust_time?: string | null;
  /** Hoogste windsnelheid vandaag (km/u). */
  maxdailywind_kmh?: number | string;
  maxdailywind_time?: string | null;
  humidity_min?: number | string;
  humidity_max?: number | string;
  humidity_min_time?: string | null;
  humidity_max_time?: string | null;
  baromrel_min_hpa?: number | string;
  baromrel_max_hpa?: number | string;
  baromrel_min_time?: string | null;
  baromrel_max_time?: string | null;
  baromabs_min_hpa?: number | string;
  baromabs_max_hpa?: number | string;
  baromabs_min_time?: string | null;
  baromabs_max_time?: string | null;
  solar_max?: number | string;
  solar_max_time?: string | null;
  uv_max?: number | string;
  uv_max_time?: string | null;
  tempin_min_c?: number | string;
  tempin_max_c?: number | string;
  tempin_min_time?: string | null;
  tempin_max_time?: string | null;
  humidityin_min?: number | string;
  humidityin_max?: number | string;
  humidityin_min_time?: string | null;
  humidityin_max_time?: string | null;
  dailyrain_mm?: number;
  /** WS90 piezo-regen (mm); met WH40 wordt dailyrain_mm het gemiddelde. */
  dailyrain_piezo_mm?: number;
  rainrate_piezo_mm?: number;
  weeklyrain_piezo_mm?: number;
  hourlyrain_piezo_mm?: number;
  last24hrain_piezo_mm?: number;
  monthlyrain_piezo_mm?: number;
  yearlyrain_piezo_mm?: number;
  weeklyrain_mm?: number;
  hourlyrain_mm?: number;
  last24hrain_mm?: number;
  monthlyrain_mm?: number | string;
  yearlyrain_mm?: number | string;
  rainrate_mm?: number;
  baromrel_hpa?: number;
  baromabs_hpa?: number;
  /** Drukverandering over barom_trend_hours (standaard 3 uur). */
  barom_trend_delta_hpa?: number;
  barom_trend_hours?: number;
  barom_trend_direction?: "up" | "down" | "steady";
  barom_trend_label?: string;
  /** WH57 / gateway: afstand laatste inslag (km) */
  lightning_km?: number | null;
  /** Aantal inslagen vandaag */
  lightning_num?: number | null;
  /** Laatste inslag (Amsterdam wall clock) */
  lightning_time?: string | null;
  lightning_time_raw?: number | null;
  /** WH57 / barometer: kans op onweer (console-icoon zonder inslag). */
  lightning_storm_risk?: boolean;
  /** Houdt stormkans aan (Amsterdam) zoals HP2550-console. */
  lightning_storm_risk_until?: string | null;
  /** WS90 batterijspanning (V) */
  ws90_voltage_v?: number;
  ws90_cap_voltage_v?: number;
  /** Ecowitt batterijvelden (ruw) */
  wh65batt?: number | string;
  wh25batt?: number | string;
  wh57batt?: number | string;
  wh90batt?: number | string;
  /** WH40 kiepbakje-batterij (volt of 0–5-schaal). */
  wh40batt?: number | string;
  batt2?: number | string;
  stationtype?: string;
  model?: string;
  /** Laatste update per bron bij merged ingest. */
  weer_sources?: {
    gw1100_at?: string | null;
    hp2550_at?: string | null;
  };
  freq?: string;
  uv?: number | string;
  /** WS90 lichtsensor (lux); vaak afgeleid uit solarradiation × 126,7. */
  illuminance_lux?: number | string;
  /** Hoogste lux vandaag. */
  illuminance_max?: number | string;
  illuminance_max_time?: string | null;
  solarradiation?: number | string;
  tide_info?: string;
  server_timestamp?: string;
  [key: string]:
    | string
    | number
    | boolean
    | null
    | undefined
    | { gw1100_at?: string | null; hp2550_at?: string | null };
}

export interface WeerHistorie {
  labels: string[];
  temperatures: (number | string)[];
  gemiddelde: number;
}

export interface WeerRegenJaarMaand {
  maand: number;
  label: string;
  regen_mm: number;
}

export interface WeerRegenJaarResponse {
  jaar: number;
  maanden: WeerRegenJaarMaand[];
  jaar_totaal_mm: number;
  vandaag: string;
  kan_vorige_jaar: boolean;
  kan_volgende_jaar: boolean;
}

export interface WeerBliksemJaarMaand {
  maand: number;
  label: string;
  ontadingen: number;
}

export interface WeerBliksemJaarResponse {
  jaar: number;
  maanden: WeerBliksemJaarMaand[];
  jaar_totaal: number;
  vandaag: string;
  kan_vorige_jaar: boolean;
  kan_volgende_jaar: boolean;
}

export interface WeerRadarFrame {
  time: number;
  label: string;
  tilePath: string;
}

export interface WeerRadarResponse {
  host: string;
  frames: WeerRadarFrame[];
  generated: number | null;
  updatedAt: string;
}

export interface GetijItem {
  type: "HW" | "LW";
  tijd: string;
  hoogte: string;
  /** Vandaag / Morgen — voor weergave */
  dagLabel: string;
  /** Sorteer- en vergelijk-key (YYYY-MM-DD in Amsterdam) */
  dagKey: string;
  /** Unix-ms voor “Nu”-highlight en live status */
  at: number;
  vorige_hoogte_db?: string;
}

export interface GetijdenResponse {
  items: GetijItem[];
  source: "rws" | "open-meteo";
}

import type {
  BatterijGroep,
  BatterijHistorie,
  BatterijLive,
} from "@/lib/homewizard/battery";

export type { BatterijGroep, BatterijHistorie, BatterijLive } from "@/lib/homewizard/battery";
export type { FaseLive, FaseUnit } from "@/lib/homewizard/p1-phases";
export type { EnphaseLive } from "@/lib/enphase/types";

export interface EnergieApiRaw {
  active_power_w?: number;
  active_power_l1_w?: number;
  active_power_l2_w?: number;
  active_power_l3_w?: number;
  active_voltage_l1_v?: number;
  active_voltage_l2_v?: number;
  active_voltage_l3_v?: number;
  active_current_l1_a?: number;
  active_current_l2_a?: number;
  active_current_l3_a?: number;
  active_tariff?: number;
  total_power_import_kwh?: number;
  total_power_export_kwh?: number;
  vandaag_stroom_in_kwh?: number | string;
  vandaag_stroom_out_kwh?: number | string;
  vandaag_gas_m3?: number | string;
  total_gas_m3?: number | string;
  vandaag_water_l?: number | string;
  total_liter_m3?: number | string;
  total_liter_offset_m3?: number | string;
  active_liter_lpm?: number | string;
  error?: string;
  /** Door energie-store gezet vóór mapEnergieLive */
  batterijen?: BatterijLive[];
  batterij_groep?: BatterijGroep | null;
  batterij_hint?: string | null;
  batterij_historie?: BatterijHistorie;
  enphase?: import("@/lib/enphase/types").EnphaseLive;
}

export interface EnergieLive {
  stroom_nu: number;
  /** Per-fase P1-data; null als slimme meter geen fasevelden levert. */
  fases: import("@/lib/homewizard/p1-phases").FaseLive | null;
  tarief: number;
  stroom_vandaag_in: number | string;
  stroom_vandaag_uit: number | string;
  gas_vandaag: number | string;
  water_vandaag: number | string;
  water_actueel: number;
  /** Geschatte fysieke meterstand (m³) voor opgave */
  water_meterstand_m3: number | null;
  water_meterstand_label: string | null;
  batterijen: BatterijLive[];
  batterij_groep: BatterijGroep | null;
  batterij_vermogen_totaal: number;
  batterij_soc_gemiddeld: number | null;
  batterij_hint: string | null;
  batterij_historie: BatterijHistorie;
  enphase: import("@/lib/enphase/types").EnphaseLive | null;
}

export interface EnergieHistorie {
  labels: string[];
  wattage: (number | null)[];
  gemiddelde: number;
}

export interface EnergieMaandDag {
  dag: string;
  label: string;
  net_in_kwh: number;
  net_uit_kwh: number;
  batterij_kwh: number;
}

export interface EnergieMaandResponse {
  jaar: number;
  maand: number;
  maand_label: string;
  dagen: EnergieMaandDag[];
  vandaag: string;
  kan_vorige_maand: boolean;
  kan_volgende_maand: boolean;
}

export type WeatherCondition =
  | "rain"
  | "snow"
  | "thunder"
  | "storm"
  | "wind"
  | "fog"
  | "night-fog"
  | "night"
  | "night-partly-cloudy"
  | "night-cloudy"
  | "dusk"
  | "evening"
  | "dawn"
  | "sunny"
  | "partly-cloudy"
  | "cloudy";

/** Laagste gemeten zicht van KNMI-stations rond Harlingen (via Buienradar). */
export interface NearbyVisibility {
  stationName: string;
  visibilityM: number;
  distanceKm: number;
  measuredAt: string | null;
}

/** Regenvoorspelling (Open-Meteo, uurlijks). */
export interface PrecipForecastSlot {
  at: number;
  label: string;
  precipitationMm: number;
  probabilityPct: number | null;
}

/** Actuele lucht (Open-Meteo) voor hero-achtergrond. */
export interface OpenMeteoSky {
  cloudCoverPct: number;
  weatherCode: number;
  precipitationMm: number;
  /** Gemeten kortgolvige instraling (W/m²); betrouwbaarder dan bewolking/weercode bij lokale afwijkingen. */
  shortwaveRadiationWm2: number | null;
}

export interface PrecipForecastResponse {
  slots: PrecipForecastSlot[];
  hours: number;
  currentSky: OpenMeteoSky | null;
  source: "open-meteo";
  updatedAt: string;
}

/** Officiële KNMI-waarschuwingen (lokaal/polygon; legacy provincie-fallback). */
export interface KnmiWarningItem {
  level: 1 | 2 | 3;
  levelLabel: string;
  phenomenonId: string;
  phenomenonLabel: string;
  validFrom: string;
  validTo: string;
  /** Geldt de waarschuwing nu (±tolerantie rond het tijdvak)? */
  active: boolean;
  texts: string[];
  /** Getroffen gebied (polygon-beschrijving of provincie bij legacy). */
  areaLabel: string;
  warningType: "warning" | "potentially-dangerous-weather";
}

export interface KnmiWaarschuwingenApi {
  /** Weergavelabel voor de dashboardlocatie (Harlingen). */
  locationLabel: string;
  /** @deprecated Legacy provinciecode; blijft gevuld voor compat. */
  province: string;
  maxLevel: 0 | 1 | 2 | 3;
  maxLevelLabel: string;
  warnings: KnmiWarningItem[];
  sourceFile: string | null;
  source: "public-local" | "legacy-province";
  updatedAt: string;
}

export interface AstronomieApi {
  period: "night" | "dawn" | "day" | "evening";
  /** Dagdeel volgens de klok: Nacht/Ochtend/Middag/Avond */
  clockLabel: string;
  sunriseLabel: string;
  sunsetLabel: string;
  daylightHoursLabel: string;
  sunProgress: number;
  sunBelowHorizon: boolean;
  sunAltitudeDeg: number;
  moon: {
    phase: number;
    fraction: number;
    label: string;
    illuminationPct: number;
    riseLabel: string | null;
    setLabel: string | null;
  };
}
