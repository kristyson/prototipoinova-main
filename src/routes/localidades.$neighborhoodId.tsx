import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Bell, MapPin } from "lucide-react";

import { RiskBadge } from "@/components/common/RiskGauge";
import { Telemetry } from "@/components/dashboard/MonitoringSeries";
import { MapPanel } from "@/components/map/MapPanel";
import { useMonitoring } from "@/context/MonitoringContext";
import { getMunicipality, NEIGHBORHOODS, STATION } from "@/data/regions";

export const Route = createFileRoute("/localidades/$neighborhoodId")({
  head: () => ({
    meta: [
      { title: "Localidade | ProTerra" },
      { name: "description", content: "Localização, telemetria e registros da estação ProTerra." },
    ],
  }),
  component: LocalidadePage,
});

const stamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "short",
});

function LocalidadePage() {
  const { neighborhoodId } = Route.useParams();
  const { sensors, alerts, alertsConnection, mode, databaseConnection } = useMonitoring();
  const neighborhood = NEIGHBORHOODS.find(({ id }) => id === neighborhoodId);
  if (!neighborhood) {
    return (
      <section className="dash-panel about-section">
        <h1>Localidade indisponível</h1>
        <p>Confira os pontos disponíveis no painel.</p>
        <Link to="/localidades" className="dash-text-link">
          Consultar localidades
        </Link>
      </section>
    );
  }

  const municipality = getMunicipality(neighborhood.municipalityId);
  const scoped = sensors.filter((sensor) => sensor.neighborhoodId === neighborhood.id);
  const simulated = mode === "simulacao";
  const hasRecent = scoped.some((sensor) => sensor.status === "online");
  const localAlerts = alerts
    .filter(
      (alert) => alert.neighborhoodId === neighborhood.id && Boolean(alert.simulated) === simulated,
    )
    .slice(0, 8);
  const last = scoped.length ? Math.max(...scoped.map((sensor) => sensor.lastUpdate)) : null;

  return (
    <div className="pro-dashboard">
      <header className="dash-intro">
        <div>
          <h1>{neighborhood.name}</h1>
          <p>
            {neighborhood.id === STATION.id ? "Ibura · " : ""}
            {municipality?.name} · Pernambuco
          </p>
        </div>
        <Link to="/localidades" className="dash-button">
          <MapPin size={17} aria-hidden="true" /> Ver localidades
        </Link>
      </header>
      <div className="dash-scope">
        <div className="dash-scope-location">
          <Activity size={17} aria-hidden="true" />
          <strong>{simulated ? "Fonte: simulação" : "Fonte: Firebase"}</strong>
          {last && <span>Última amostra {stamp.format(last)}</span>}
        </div>
        <span className="dash-status" data-tone={hasRecent ? "live" : "idle"}>
          <i aria-hidden="true" />
          {simulated
            ? "Dados simulados"
            : databaseConnection === "erro"
              ? "Banco indisponível"
              : hasRecent
                ? "Recebendo leituras"
                : last
                  ? "Sem atualização"
                  : "Sem leituras disponíveis"}
        </span>
      </div>
      <div className="dash-analysis">
        <section className="dash-panel" aria-labelledby="station-readings">
          <div className="dash-panel-heading">
            <h2 id="station-readings">
              <Activity size={18} aria-hidden="true" /> Telemetria por canal
            </h2>
            <Link to="/historico" className="dash-text-link">
              Histórico
            </Link>
          </div>
          <Telemetry sensors={scoped} />
        </section>
        <section className="dash-panel" aria-labelledby="station-map">
          <div className="dash-panel-heading">
            <h2 id="station-map">
              <MapPin size={18} aria-hidden="true" /> Localização
            </h2>
          </div>
          <MapPanel
            municipalityId={neighborhood.municipalityId}
            neighborhoodId={neighborhood.id}
            height="16.5rem"
            interactive={false}
          />
        </section>
      </div>
      <section className="dash-panel" aria-labelledby="station-alerts">
        <div className="dash-panel-heading">
          <h2 id="station-alerts">
            <Bell size={18} aria-hidden="true" /> Alertas desta localidade
          </h2>
          <Link to="/alertas" className="dash-text-link">
            Ver alertas
          </Link>
        </div>
        {!simulated && alertsConnection !== "conectado" ? (
          <p className="dash-quiet">
            {alertsConnection === "erro"
              ? "Registros indisponíveis."
              : "Consultando registros de alertas."}
          </p>
        ) : localAlerts.length > 0 ? (
          <ul className="dash-events">
            {localAlerts.map((alert) => (
              <li key={alert.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <time dateTime={new Date(alert.createdAt).toISOString()}>
                  {stamp.format(alert.createdAt)}
                </time>
                <RiskBadge level={alert.level} />
                <span>{alert.description}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dash-quiet">Nenhum alerta registrado para esta localidade.</p>
        )}
      </section>
    </div>
  );
}
