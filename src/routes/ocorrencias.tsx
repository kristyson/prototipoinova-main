import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownToLine, ClipboardList } from "lucide-react";

import { RiskBadge } from "@/components/common/RiskGauge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMonitoring } from "@/context/MonitoringContext";
import { downloadCsv } from "@/lib/export";
import { buildOccurrences } from "@/lib/occurrences";

export const Route = createFileRoute("/ocorrencias")({
  head: () => ({
    meta: [
      { title: "Ocorrências | ProTerra" },
      {
        name: "description",
        content: "Consulte os registros vinculados aos alertas do painel ProTerra.",
      },
    ],
  }),
  component: OcorrenciasPage,
});

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "short",
});
const statusLabel = { ativo: "Alerta ativo", encerrado: "Alerta encerrado" };
const originLabel = { ia: "Automático", manual: "Operador" };

function OcorrenciasPage() {
  const { alerts, alertsConnection } = useMonitoring();
  const occurrences = buildOccurrences(alerts);
  const available = alertsConnection === "conectado";

  function exportOccurrences() {
    downloadCsv(
      "proterra-ocorrencias.csv",
      occurrences.map((occurrence) => ({
        criado_em: new Date(occurrence.createdAt).toISOString(),
        encerrado_em: occurrence.closedAt ? new Date(occurrence.closedAt).toISOString() : "",
        municipio: occurrence.municipality,
        localidade: occurrence.neighborhood,
        nivel_experimental: occurrence.level,
        status_alerta: statusLabel[occurrence.status],
        origem: originLabel[occurrence.origin],
        descricao: occurrence.description,
      })),
    );
  }

  return (
    <div className="pro-dashboard">
      <header className="dash-intro">
        <div>
          <h1>Ocorrências</h1>
          <p>Registros vinculados aos alertas emitidos no painel.</p>
        </div>
        <Button
          variant="outline"
          disabled={!available || !occurrences.length}
          onClick={exportOccurrences}
        >
          <ArrowDownToLine size={16} aria-hidden="true" /> Exportar CSV
        </Button>
      </header>
      <section className="dash-panel" aria-labelledby="occurrence-list">
        <div className="dash-panel-heading">
          <h2 id="occurrence-list">
            <ClipboardList size={18} aria-hidden="true" /> Registros
          </h2>
        </div>
        {available && occurrences.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registro</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Nível experimental</TableHead>
                <TableHead>Estado do alerta</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Descrição</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {occurrences.map((occurrence) => (
                <TableRow key={occurrence.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    <time dateTime={new Date(occurrence.createdAt).toISOString()}>
                      {dateTime.format(occurrence.createdAt)}
                    </time>
                  </TableCell>
                  <TableCell>
                    {occurrence.neighborhood}
                    <span className="block text-muted-foreground">{occurrence.municipality}</span>
                  </TableCell>
                  <TableCell>
                    <RiskBadge level={occurrence.level} />
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{statusLabel[occurrence.status]}</Badge>
                  </TableCell>
                  <TableCell>{originLabel[occurrence.origin]}</TableCell>
                  <TableCell className="min-w-48 whitespace-normal">
                    {occurrence.description}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="dash-quiet" role="status">
            {available
              ? "Nenhum registro encontrado."
              : alertsConnection === "erro"
                ? "Registros indisponíveis."
                : "Consultando registros de alertas."}
          </p>
        )}
      </section>
    </div>
  );
}
