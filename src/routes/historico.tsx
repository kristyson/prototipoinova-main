import { createFileRoute } from "@tanstack/react-router";
import { Activity, Download, History } from "lucide-react";

import { Telemetry } from "@/components/dashboard/MonitoringSeries";
import { MultiSensorChart } from "@/components/charts/SensorCharts";
import { FilterBar } from "@/components/dashboard/FilterBar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMonitoring } from "@/context/MonitoringContext";
import { getMunicipality, getNeighborhood, getSensorMeta, PERIODS } from "@/data/regions";
import { downloadCsv } from "@/lib/export";
import { SCENARIOS } from "@/lib/simulation-engine";

export const Route = createFileRoute("/historico")({
  head: () => ({ meta: [{ title: "Histórico de leituras | ProTerra" }] }),
  component: HistoricoPage,
});

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const stamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "short",
});

function HistoricoPage() {
  const { filters, sensorsIn, simulationHistory, mode } = useMonitoring();
  const scope = sensorsIn(filters.municipalityId, filters.neighborhoodId);
  const sensors = scope.filter(
    ({ type }) => filters.sensorType === "all" || type === filters.sensorType,
  );
  const period = PERIODS.find(({ id }) => id === filters.period) ?? PERIODS[0];
  const cutoff = Date.now() - period.hours * 3_600_000;
  const rows = sensors.map((sensor) => {
    const values = sensor.history
      .filter(({ timestamp }) => timestamp >= cutoff)
      .map(({ value }) => value);
    return {
      sensor,
      count: values.length,
      min: values.length ? Math.min(...values) : null,
      max: values.length ? Math.max(...values) : null,
      average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null,
    };
  });
  const records = rows.filter(({ count }) => count > 0);
  const labelFor = (type: (typeof sensors)[number]["type"]) =>
    type === "pluviosidade" && mode === "real" ? "Sensor de chuva" : getSensorMeta(type).label;

  function exportSummary() {
    downloadCsv(
      "proterra-resumo-" + filters.period + ".csv",
      records.map(({ sensor, count, min, average, max }) => ({
        ponto: getNeighborhood(sensor.neighborhoodId)?.name ?? sensor.neighborhoodId,
        sensor: sensor.code,
        tipo: labelFor(sensor.type),
        periodo: filters.period,
        origem: mode === "simulacao" ? "Simulação" : "Firebase",
        amostras: count,
        minimo: min ?? "",
        media: average ?? "",
        maximo: max ?? "",
      })),
    );
  }

  return (
    <div className="pro-dashboard">
      <header className="work-heading">
        <div>
          <h1>Histórico</h1>
          <p>Consulte séries por canal, compare períodos e exporte as leituras.</p>
        </div>
        <button
          type="button"
          className="dash-button"
          disabled={!records.length}
          onClick={exportSummary}
        >
          <Download size={17} aria-hidden="true" /> Exportar resumo
        </button>
      </header>
      <FilterBar />
      <section className="dash-panel work-chart" aria-labelledby="history-chart">
        <div className="dash-panel-heading">
          <h2 id="history-chart">
            <Activity size={18} aria-hidden="true" /> Série de leituras
          </h2>
          <span className="dash-status">{period.label}</span>
        </div>
        <Telemetry sensors={scope} chartHeight={270} />
      </section>
      <section className="dash-panel" aria-labelledby="history-summary">
        <div className="dash-panel-heading">
          <h2 id="history-summary">
            <History size={18} aria-hidden="true" /> Resumo do período
          </h2>
          <span className="text-sm text-muted-foreground">
            {records.length} canais com amostras
          </span>
        </div>
        {records.length === 0 ? (
          <p className="dash-quiet">
            Sem amostras para este recorte. Experimente ampliar o período.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Canal</TableHead>
                <TableHead>Ponto</TableHead>
                <TableHead>Amostras</TableHead>
                <TableHead>Mínimo</TableHead>
                <TableHead>Média</TableHead>
                <TableHead>Máximo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map(({ sensor, count, min, average, max }) => (
                <TableRow key={sensor.id}>
                  <TableCell className="font-semibold">{labelFor(sensor.type)}</TableCell>
                  <TableCell>{getNeighborhood(sensor.neighborhoodId)?.name}</TableCell>
                  <TableCell className="tabular-nums">{count}</TableCell>
                  {[min, average, max].map((value, index) => (
                    <TableCell key={index} className="tabular-nums">
                      {value === null ? "—" : number.format(value)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <details className="dash-panel work-disclosure">
        <summary>Ver séries agregadas por canal</summary>
        {records.length ? (
          <MultiSensorChart
            sensors={sensors}
            period={filters.period}
            height={280}
            showUnits={mode === "simulacao"}
          />
        ) : (
          <p className="dash-quiet">Sem amostras no período selecionado.</p>
        )}
      </details>
      <details className="dash-panel work-disclosure">
        <summary>
          Simulações registradas <span>{simulationHistory.length}</span>
        </summary>
        {simulationHistory.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Início</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Cenário</TableHead>
                <TableHead>Pico do índice</TableHead>
                <TableHead>Duração</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {simulationHistory.map((run) => (
                <TableRow key={run.id}>
                  <TableCell>{stamp.format(run.startedAt)}</TableCell>
                  <TableCell>
                    {getNeighborhood(run.neighborhoodId)?.name} ·{" "}
                    {getMunicipality(run.municipalityId)?.name}
                  </TableCell>
                  <TableCell>{SCENARIOS[run.scenario].label}</TableCell>
                  <TableCell>{run.peakScore}</TableCell>
                  <TableCell>{Math.round(run.durationMs / 1000)} s</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="dash-quiet">Nenhuma simulação registrada.</p>
        )}
      </details>
    </div>
  );
}
