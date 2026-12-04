import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";

import { AiAnalysisPanel } from "@/components/ai/AiAnalysisPanel";
import { DecisionLog } from "@/components/ai/DecisionLog";
import { ForecastPanel } from "@/components/ai/ForecastPanel";
import { RecommendedActionsPanel } from "@/components/ai/RecommendedActionsPanel";
import { RiskBadge, RiskGauge } from "@/components/common/RiskGauge";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMonitoring } from "@/context/MonitoringContext";
import { NEIGHBORHOODS, getMunicipality } from "@/data/regions";
import { assessRisk } from "@/lib/ai";
import { explainClassification } from "@/lib/intelligence";

export const Route = createFileRoute("/central-inteligencia")({
  head: () => ({
    meta: [
      { title: "Análises experimentais | ProTerra" },
      {
        name: "description",
        content: "Análise das leituras, classificação experimental e projeções de demonstração.",
      },
      { property: "og:title", content: "Análises experimentais | ProTerra" },
      {
        property: "og:description",
        content: "Consulte as regras e os limites das análises do protótipo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntelligenceCenterPage,
});

function IntelligenceCenterPage() {
  const { filters, sensorsIn, sensors, timeline } = useMonitoring();

  const scoped = sensorsIn(filters.municipalityId, filters.neighborhoodId, filters.sensorType);
  const risk = assessRisk(scoped);

  const scopeLabel =
    filters.neighborhoodId !== "all"
      ? (NEIGHBORHOODS.find((n) => n.id === filters.neighborhoodId)?.name ?? "escopo selecionado")
      : filters.municipalityId !== "all"
        ? (getMunicipality(filters.municipalityId)?.name ?? "escopo selecionado")
        : "Região Metropolitana do Recife";

  const hasRecent = scoped.some((sensor) => sensor.status === "online");
  const classifications = NEIGHBORHOODS.flatMap((neighborhood) => {
    const local = sensors.filter(
      (sensor) => sensor.neighborhoodId === neighborhood.id && sensor.status === "online",
    );
    if (local.length === 0) return [];
    const localRisk = assessRisk(local);
    return [
      { neighborhood, risk: localRisk, explanation: explainClassification(localRisk, local) },
    ];
  }).sort((a, b) => b.risk.score - a.risk.score);

  return (
    <>
      <div>
        <h1 className="font-display text-xl font-bold">Análises experimentais</h1>
        <p className="text-muted-foreground">
          Regras de classificação aplicadas às leituras do protótipo. As projeções têm uso
          demonstrativo.
        </p>
      </div>
      <FilterBar />
      {!hasRecent ? (
        <section className="dash-panel about-section">
          <h2>Sem leituras recentes</h2>
          <p>
            O cálculo fica indisponível até a chegada de novas amostras para o recorte selecionado.
          </p>
          <Link to="/" className="dash-text-link">
            Acompanhar telemetria
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <AiAnalysisPanel sensors={scoped} risk={risk} scopeLabel={scopeLabel} />
            </div>
            <div className="space-y-4">
              <Card className="glass border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Índice calculado</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-2">
                  <RiskGauge score={risk.score} size={150} label="Índice combinado" />
                  <RiskBadge level={risk.level} />
                  <p className="text-center text-xs text-muted-foreground">
                    Previsão em 24h: <strong className="text-foreground">não validada</strong> ·
                    tendência {risk.trend}
                  </p>
                </CardContent>
              </Card>
              <ForecastPanel risk={risk} sensors={scoped} />
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <RecommendedActionsPanel risk={risk} />
            <DecisionLog events={timeline} />
          </div>

          <Card className="glass border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Classificação por localidade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {classifications.map(({ neighborhood, risk: localRisk, explanation }) => (
                <Link
                  key={neighborhood.id}
                  to="/localidades/$neighborhoodId"
                  params={{ neighborhoodId: neighborhood.id }}
                  className="block rounded-lg border border-border/50 bg-secondary/20 p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">
                      {neighborhood.name}{" "}
                      <span className="text-xs text-muted-foreground">
                        · {getMunicipality(neighborhood.municipalityId)?.name}
                      </span>
                    </p>
                    <span className="font-display tabular-nums text-sm">{localRisk.score}</span>
                    <RiskBadge level={localRisk.level} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{explanation}</p>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
