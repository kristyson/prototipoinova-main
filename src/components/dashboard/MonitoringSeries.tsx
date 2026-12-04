import { Link } from "@tanstack/react-router";
import { Activity, ArrowDownToLine, ChartNoAxesCombined, RotateCcw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useMonitoring } from "@/context/MonitoringContext";
import { PERIODS, SENSOR_TYPES } from "@/data/regions";
import { SAMPLE_FRESHNESS_MS } from "@/lib/real-data";
import { downloadCsv } from "@/lib/export";
import type { Filters, Sensor, SensorType } from "@/types";

const FIELD_TRIAL = [
  { label: "Umidade do solo", before: 3, after: 65 },
  { label: "Sensor de chuva", before: 1, after: 75 },
  { label: "Índice experimental", before: 6, after: 58 },
];

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  hour: "2-digit",
  minute: "2-digit",
});
const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "short",
});

function FieldTrial() {
  const [revision, setRevision] = useState(0);

  return (
    <div className="series-body">
      <div className="trial-context">
        <div>
          <h3>Ensaio de molhamento</h3>
          <p>Escola SENAI Paulista · 18/11/2026</p>
        </div>
        <button
          type="button"
          className="trial-replay"
          onClick={() => setRevision((value) => value + 1)}
          aria-label="Rever animação da comparação"
        >
          <RotateCcw size={15} aria-hidden="true" /> Rever comparação
        </button>
      </div>
      <div className="trial-guide" aria-hidden="true">
        <div className="trial-legend">
          <span>
            <i /> Antes
          </span>
          <span>
            <i /> Após
          </span>
        </div>
        <div className="trial-axis">
          {[0, 25, 50, 75, 100].map((tick) => (
            <span key={tick} style={{ left: tick + "%" }}>
              {tick}
            </span>
          ))}
        </div>
        <span>Variação</span>
      </div>
      <ul
        key={revision}
        className="trial-chart"
        aria-label="Comparação das leituras antes e após o molhamento, em escala de 0 a 100"
      >
        {FIELD_TRIAL.map(({ label, before, after }, index) => (
          <li key={label} className="trial-row">
            <span className="trial-label">{label}</span>
            <div
              className="trial-track"
              style={
                {
                  "--before": before + "%",
                  "--after": after + "%",
                  "--trial-delay": index * 64 + "ms",
                } as CSSProperties
              }
            >
              <span className="trial-range" aria-hidden="true" />
              <span className="trial-marker trial-marker-before">
                <span className="sr-only">Antes: </span>
                {before}
              </span>
              <span className="trial-marker trial-marker-after">
                <span className="sr-only">Após: </span>
                {after}
              </span>
            </div>
            <span className="trial-delta">
              <span className="sr-only">Variação: </span>+{after - before}
            </span>
          </li>
        ))}
      </ul>
      <div className="trial-caption">
        <span>Escala de 0 a 100 · Fonte: Entrega 8, pp. 1–2</span>
        <Link to="/sobre" hash="ensaio-de-campo" className="dash-text-link">
          Contexto do ensaio
        </Link>
      </div>
    </div>
  );
}

export function Telemetry({
  sensors,
  fixedSensor,
  chartHeight = 142,
}: {
  sensors: Sensor[];
  fixedSensor?: Sensor;
  chartHeight?: number;
}) {
  const { filters, setFilters, mode, databaseConnection } = useMonitoring();
  const [channel, setChannel] = useState<SensorType>("umidade");
  const activeChannel = filters.sensorType === "all" ? channel : filters.sensorType;
  const series = fixedSensor ?? sensors.find((sensor) => sensor.type === activeChannel);
  const period = PERIODS.find((option) => option.id === filters.period) ?? PERIODS[0];
  const cutoff = Date.now() - period.hours * 3_600_000;
  const readings = series?.history.filter((point) => point.timestamp >= cutoff) ?? [];
  const chartPoints: { timestamp: number; value: number | null }[] = [];
  for (const [index, point] of readings.entries()) {
    const previous = readings[index - 1];
    if (previous && mode === "real" && point.timestamp - previous.timestamp > SAMPLE_FRESHNESS_MS) {
      chartPoints.push({ timestamp: (previous.timestamp + point.timestamp) / 2, value: null });
    }
    chartPoints.push(point);
  }
  const last = readings.at(-1);
  const unit = mode === "simulacao" ? series?.unit : undefined;

  function exportReadings() {
    if (!series) return;
    downloadCsv(
      "proterra-" + series.id + ".csv",
      readings.map(({ timestamp, value }) => ({
        ponto: series.neighborhoodId,
        canal: series.type,
        origem: mode === "simulacao" ? "simulação" : "Firebase",
        amostra: new Date(timestamp).toISOString(),
        valor: value,
        unidade: unit ?? "não confirmada",
      })),
    );
  }

  return (
    <div className="series-body">
      <div className="telemetry-tools">
        {!fixedSensor && (
          <label>
            <span>Canal</span>
            <select
              aria-label="Canal"
              value={activeChannel}
              onChange={(event) => {
                const type = event.target.value as SensorType;
                setChannel(type);
                setFilters({ sensorType: type });
              }}
            >
              {SENSOR_TYPES.map(({ id, label }) => (
                <option key={id} value={id}>
                  {id === "pluviosidade" && mode === "real" ? "Sensor de chuva" : label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span>Período</span>
          <select
            aria-label="Período"
            value={filters.period}
            onChange={(event) => setFilters({ period: event.target.value as Filters["period"] })}
          >
            {PERIODS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {last ? (
        <>
          <p className="telemetry-last">
            <strong>
              {number.format(last.value)}
              {unit ? " " + unit : ""}
            </strong>
            <span>
              {dateTime.format(last.timestamp)} · {readings.length}{" "}
              {readings.length === 1 ? "amostra" : "amostras"}
            </span>
          </p>
          <div
            key={(series?.id ?? activeChannel) + ":" + filters.period}
            className="telemetry-chart"
            style={{ height: chartHeight }}
            role="img"
            aria-label={
              "Série com " +
              readings.length +
              " amostras. Último valor: " +
              number.format(last.value)
            }
          >
            <ResponsiveContainer width="100%" height={chartHeight} minWidth={0}>
              <AreaChart data={chartPoints} margin={{ top: 12, right: 14, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="timestamp"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(stamp: number) =>
                    filters.period === "24h" ? clock.format(stamp) : dateTime.format(stamp)
                  }
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  width={43}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: 8,
                  }}
                  labelFormatter={(stamp: number) => dateTime.format(stamp)}
                  formatter={(value: number) => [number.format(value), "Leitura"]}
                />
                <Area
                  dataKey="value"
                  type="linear"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fill="var(--primary)"
                  fillOpacity={0.12}
                  dot={readings.length < 12 ? { r: 2 } : false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <div className="telemetry-empty">
          <Activity aria-hidden="true" size={24} />
          <strong>
            {databaseConnection === "conectando" && mode === "real"
              ? "Aguardando o Firebase"
              : "Sem amostras no período"}
          </strong>
          <span>Consulte outro canal ou amplie o período.</span>
        </div>
      )}
      <div className="trial-caption">
        <span>
          {mode === "simulacao" ? "Dados simulados" : "Firebase · unidades de campo a confirmar"}
        </span>
        <button
          type="button"
          className="dash-text-link"
          onClick={exportReadings}
          disabled={readings.length === 0}
        >
          <ArrowDownToLine size={15} aria-hidden="true" /> Exportar CSV
        </button>
      </div>
    </div>
  );
}

export function MonitoringSeries({
  sensors,
  hasRecent,
}: {
  sensors: Sensor[];
  hasRecent: boolean;
}) {
  const { mode } = useMonitoring();
  const [view, setView] = useState<"telemetria" | "ensaio" | null>(null);
  const activeView = view ?? (hasRecent || mode === "simulacao" ? "telemetria" : "ensaio");

  return (
    <section className="dash-panel series-panel" aria-labelledby="series-title">
      <div className="dash-panel-heading">
        <h2 id="series-title">
          <ChartNoAxesCombined size={19} aria-hidden="true" /> Leituras e evidências
        </h2>
        <div
          className="dash-segment"
          data-view={activeView}
          role="group"
          aria-label="Origem do gráfico"
        >
          <button
            type="button"
            aria-pressed={activeView === "telemetria"}
            onClick={() => setView("telemetria")}
          >
            Telemetria
          </button>
          <button
            type="button"
            aria-pressed={activeView === "ensaio"}
            onClick={() => setView("ensaio")}
          >
            Ensaio de campo
          </button>
        </div>
      </div>
      <div className="series-window">
        <div className="series-view" inert={activeView !== "telemetria"}>
          <Telemetry sensors={sensors} />
        </div>
        <div className="series-view" inert={activeView !== "ensaio"}>
          <FieldTrial />
        </div>
      </div>
    </section>
  );
}
