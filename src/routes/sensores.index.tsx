import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, CloudRain, Cpu, Droplets, TriangleRight } from "lucide-react";
import { useState } from "react";

import { FilterBar } from "@/components/dashboard/FilterBar";
import { Telemetry } from "@/components/dashboard/MonitoringSeries";
import { useMonitoring } from "@/context/MonitoringContext";
import { getNeighborhood, getSensorMeta } from "@/data/regions";

export const Route = createFileRoute("/sensores/")({
  head: () => ({ meta: [{ title: "Sensores | ProTerra" }] }),
  component: SensoresPage,
});

const icons = {
  pluviosidade: CloudRain,
  umidade: Droplets,
  inclinacao: TriangleRight,
  vibracao: Activity,
};
const stamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "medium",
});
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function SensoresPage() {
  const { filters, sensorsIn, mode, databaseConnection } = useMonitoring();
  const [selectedId, setSelectedId] = useState<string>();
  const sensors = sensorsIn(filters.municipalityId, filters.neighborhoodId, filters.sensorType);
  const selected = sensors.find(({ id }) => id === selectedId) ?? sensors[0];
  const simulated = mode === "simulacao";
  const labelFor = (type: (typeof sensors)[number]["type"]) =>
    type === "pluviosidade" && !simulated ? "Sensor de chuva" : getSensorMeta(type).label;

  return (
    <div className="pro-dashboard">
      <header className="work-heading">
        <div>
          <h1>Sensores</h1>
          <p>Selecione um canal para consultar a série de leituras.</p>
        </div>
        <span className="dash-status">{simulated ? "Dados simulados" : "Fonte: Firebase"}</span>
      </header>
      <FilterBar />
      <div className="work-grid work-sensor-grid">
        <section className="dash-panel" aria-labelledby="sensor-list-title">
          <div className="dash-panel-heading">
            <h2 id="sensor-list-title">
              <Cpu size={18} aria-hidden="true" /> Canais
            </h2>
          </div>
          {sensors.length === 0 ? (
            <p className="dash-quiet" role="status">
              {databaseConnection === "conectando"
                ? "Consultando o Firebase."
                : databaseConnection === "erro"
                  ? "Firebase indisponível."
                  : "Nenhum canal no recorte selecionado."}
            </p>
          ) : (
            <ul className="work-channel-list">
              {sensors.map((sensor) => {
                const Icon = icons[sensor.type];
                const last = sensor.history.at(-1);
                const status =
                  sensor.status === "online"
                    ? "Leitura recente"
                    : sensor.status === "manutencao"
                      ? "Em manutenção"
                      : last
                        ? "Sem atualização"
                        : "Sem leitura";
                return (
                  <li key={sensor.id}>
                    <button
                      type="button"
                      aria-pressed={selected?.id === sensor.id}
                      onClick={() => setSelectedId(sensor.id)}
                    >
                      <Icon size={20} aria-hidden="true" />
                      <span>
                        <strong>{labelFor(sensor.type)}</strong>
                        <small>
                          {getNeighborhood(sensor.neighborhoodId)?.name} · {status}
                        </small>
                      </span>
                      <span className="work-channel-value">
                        {last
                          ? number.format(last.value) + (simulated ? " " + sensor.unit : "")
                          : "—"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        {selected && (
          <section className="dash-panel work-chart" aria-labelledby="sensor-chart-title">
            <div className="dash-panel-heading">
              <h2 id="sensor-chart-title">
                <Activity size={18} aria-hidden="true" /> {labelFor(selected.type)}
              </h2>
              <Link
                to="/sensores/$sensorId"
                params={{ sensorId: selected.id }}
                className="dash-text-link"
              >
                Ficha do sensor
              </Link>
            </div>
            <div className="work-chart-context">
              {selected.history.at(-1)
                ? "Última amostra · " + stamp.format(selected.history.at(-1)!.timestamp)
                : "Sem amostras registradas"}
            </div>
            <Telemetry sensors={sensors} fixedSensor={selected} chartHeight={250} />
          </section>
        )}
      </div>
    </div>
  );
}
