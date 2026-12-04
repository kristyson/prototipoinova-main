import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Bell, Clock3, Gauge, SlidersHorizontal, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { FilterBar } from "@/components/dashboard/FilterBar";
import { MonitoringSeries } from "@/components/dashboard/MonitoringSeries";
import { StationSnapshot } from "@/components/dashboard/StationSnapshot";
import { TerrainHero } from "@/components/dashboard/TerrainHero";
import { SimulationControl } from "@/components/simulation/SimulationControl";
import { useMonitoring } from "@/context/MonitoringContext";
import { getNeighborhood, SENSOR_TYPES, STATION } from "@/data/regions";
import { SAMPLE_FRESHNESS_MS } from "@/lib/real-data";
import { RISK_LABEL } from "@/lib/ai";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visão geral | ProTerra" },
      {
        name: "description",
        content: "Telemetria de encostas para apoiar a priorização de vistorias pela Defesa Civil.",
      },
      { property: "og:title", content: "Visão geral | ProTerra" },
    ],
  }),
  component: DashboardPage,
});

const localDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "medium",
});
const localTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function DashboardPage() {
  const {
    filters,
    sensorsIn,
    riskFor,
    alerts,
    alertsConnection,
    timeline,
    mode,
    isOperator,
    databaseConnection,
  } = useMonitoring();
  const simulated = mode === "simulacao";
  const scoped = sensorsIn(filters.municipalityId, filters.neighborhoodId);
  const recent = scoped.filter((sensor) => sensor.status === "online");
  const latest = scoped.length > 0 ? Math.max(...scoped.map((sensor) => sensor.lastUpdate)) : null;
  const hasRecent = recent.length > 0 && (simulated || databaseConnection === "conectado");
  const canAssess = simulated ? hasRecent : hasRecent && recent.length === SENSOR_TYPES.length;
  const alertsAvailable = simulated || alertsConnection === "conectado";
  const risk = canAssess ? riskFor(filters.municipalityId, filters.neighborhoodId) : null;
  const inScope = (item: { municipalityId: string; neighborhoodId: string }) =>
    (filters.municipalityId === "all" || filters.municipalityId === item.municipalityId) &&
    (filters.neighborhoodId === "all" || filters.neighborhoodId === item.neighborhoodId);
  const activeAlerts = alerts.filter(
    (alert) => alert.status === "ativo" && Boolean(alert.simulated) === simulated && inScope(alert),
  );
  const events = simulated ? timeline.filter(inScope).slice(0, 3) : [];
  const records = activeAlerts.slice(0, 3);
  const status = simulated
    ? { label: "Em simulação", tone: "demo" }
    : databaseConnection === "erro"
      ? { label: "Banco indisponível", tone: "warning" }
      : databaseConnection === "conectado" && recent.length > 0
        ? { label: "Recebendo leituras", tone: "live" }
        : latest
          ? { label: "Sem atualização", tone: "warning" }
          : databaseConnection === "conectando"
            ? { label: "Consultando o Firebase", tone: "idle" }
            : { label: "Sem leituras disponíveis", tone: "idle" };
  const timestamp = latest;
  const scopeName =
    filters.neighborhoodId === "all" ? STATION.name : getNeighborhood(filters.neighborhoodId)?.name;

  return (
    <div className="pro-dashboard">
      <TerrainHero scopeName={scopeName} status={status} />

      <dl className="dash-metrics" aria-label="Resumo do monitoramento">
        <Metric
          icon={Gauge}
          label="Índice experimental"
          value={
            risk ? (
              <>
                {Math.round(risk.score)} <small>/ 100</small>
              </>
            ) : (
              "—"
            )
          }
          detail={
            risk
              ? RISK_LABEL[risk.level] + (simulated ? " · simulado" : "")
              : "Aguardando leituras recentes"
          }
        />
        <Metric
          icon={Activity}
          label="Canais recentes"
          value={
            <>
              {recent.length} <small>/ {SENSOR_TYPES.length}</small>
            </>
          }
          detail={simulated ? "Dados simulados" : `Últimos ${SAMPLE_FRESHNESS_MS / 1000} segundos`}
        />
        <Metric
          icon={Bell}
          label="Alertas ativos"
          value={alertsAvailable ? String(activeAlerts.length) : "—"}
          detail={
            simulated
              ? "Na simulação"
              : alertsAvailable
                ? "Registrados no painel"
                : alertsConnection === "conectando"
                  ? "Consultando registros"
                  : "Registros indisponíveis"
          }
        />
        <Metric
          icon={Clock3}
          label="Última amostra"
          value={
            timestamp ? (
              <time dateTime={new Date(timestamp).toISOString()}>
                {localTime.format(timestamp)}
              </time>
            ) : (
              "—"
            )
          }
          detail={
            timestamp ? localDate.format(timestamp) : simulated ? "Simulação" : "Fonte: Firebase"
          }
        />
      </dl>

      {isOperator && <SimulationControl compact />}

      <div className="dash-analysis">
        <MonitoringSeries sensors={scoped} hasRecent={hasRecent} />
        <StationSnapshot
          sensors={sensorsIn(STATION.municipalityId, STATION.id)}
          simulated={simulated}
        />
      </div>

      <section className="dash-panel dash-activity" aria-labelledby="recent-title">
        <div className="dash-panel-heading">
          <h2 id="recent-title">
            <Bell size={18} aria-hidden="true" /> Atividade recente
          </h2>
          <Link to="/ocorrencias" className="dash-text-link">
            Ver ocorrências
          </Link>
        </div>
        {!alertsAvailable ? (
          <p className="dash-quiet">
            {alertsConnection === "conectando"
              ? "Consultando registros de alertas."
              : "Registros de alertas indisponíveis."}
          </p>
        ) : records.length || events.length ? (
          <ul className="dash-events">
            {records.map((alert) => (
              <li key={alert.id}>{alert.description}</li>
            ))}
            {events.map((event) => (
              <li key={event.id}>{event.message}</li>
            ))}
          </ul>
        ) : (
          <p className="dash-quiet">
            Nenhum alerta ativo {simulated ? "na simulação" : "registrado para o recorte atual"}.
          </p>
        )}
      </section>

      <details className="dash-panel dash-filters">
        <summary>
          <SlidersHorizontal size={16} aria-hidden="true" /> Filtros de monitoramento
        </summary>
        <FilterBar />
      </details>

      <footer className="dash-footer">
        <span>Protótipo acadêmico · INTEGRA SENAI</span>
        <span>Índice experimental. Decisões de campo cabem à Defesa Civil.</span>
      </footer>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  detail: string;
}) {
  return (
    <div className="dash-metric">
      <dt>
        <Icon size={17} aria-hidden="true" /> {label}
      </dt>
      <dd>
        <strong>{value}</strong>
        <span>{detail}</span>
      </dd>
    </div>
  );
}
