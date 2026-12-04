import { getMunicipality, NEIGHBORHOODS } from "@/data/regions";
import type { Alert } from "@/types";

/** O registro vincula ocorrências do painel ao alerta de origem. */
export function buildOccurrences(alerts: Alert[]) {
  return alerts
    .filter((alert) => !alert.simulated)
    .map((alert) => ({
      id: alert.id,
      createdAt: alert.createdAt,
      closedAt: alert.closedAt,
      municipality: getMunicipality(alert.municipalityId)?.name ?? alert.municipalityId,
      neighborhood:
        NEIGHBORHOODS.find((area) => area.id === alert.neighborhoodId)?.name ??
        alert.neighborhoodId,
      level: alert.level,
      status: alert.status,
      origin: alert.origin,
      description: alert.description,
    }));
}
