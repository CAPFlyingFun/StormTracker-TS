export const pagesWeather = import.meta.env.BASE_URL === "/StormTracker-TS/" && !import.meta.env.VITE_API_BASE_URL;

export async function fetchPointAlerts(lat: number, lon: number, signal: AbortSignal) {
  const url = pagesWeather
    ? `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`
    : `/api/nws-alerts?lat=${lat}&lon=${lon}`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`NWS alerts HTTP ${response.status}`);
  const data = await response.json();
  if (!pagesWeather) {
    if (data.error || !Array.isArray(data.alerts)) throw new Error(data.error || 'Invalid alerts response');
    return data.alerts;
  }
  if (!Array.isArray(data.features)) throw new Error('Invalid NWS alert feed');
  return data.features.map((feature: { id: string; properties: Record<string, string>; geometry: unknown }) => {
    const p = feature.properties;
    if (!p?.event) throw new Error('Incomplete NWS alert');
    return { ...p, id: feature.id, type: p.event, areas: p.areaDesc, geometry: feature.geometry };
  });
}
