import type { WeatherData } from "@/types/diagnosis";

export const DEFAULT_COORDS = {
  latitude: 25.43,
  longitude: 77.66,
  locationName: "Shivpuri, Madhya Pradesh",
};

function describeWmoCode(code?: number): string {
  if (code === undefined || code === null) return "Clear to Partly Cloudy";
  if (code === 0) return "Clear Sky";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Fog / Mist";
  if (code <= 57) return "Light Drizzle";
  if (code <= 67) return "Rainy";
  if (code <= 77) return "Snow / Sleet";
  if (code <= 82) return "Rain Showers";
  if (code <= 99) return "Thunderstorm";
  return "Variable Weather";
}

export async function fetchOpenMeteoWeather(
  latitude: number = DEFAULT_COORDS.latitude,
  longitude: number = DEFAULT_COORDS.longitude,
  locationName?: string,
  isFallback: boolean = false
): Promise<WeatherData> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,weather_code"
  );
  url.searchParams.set(
    "hourly",
    "precipitation_probability"
  );
  url.searchParams.set("forecast_days", "1");
  url.searchParams.set("timezone", "auto");

  const res = await fetch(url.toString(), {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Open-Meteo returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const current = data?.current ?? {};
  const hourlyProbs: number[] = Array.isArray(data?.hourly?.precipitation_probability)
    ? data.hourly.precipitation_probability
    : [];

  const maxNext6hRain =
    hourlyProbs.length > 0
      ? Math.max(...hourlyProbs.slice(0, 6).map((v) => (typeof v === "number" ? v : 0)))
      : 0;

  const rainProb =
    typeof current.precipitation_probability === "number"
      ? current.precipitation_probability
      : maxNext6hRain;

  return {
    temperature:
      typeof current.temperature_2m === "number"
        ? Math.round(current.temperature_2m * 10) / 10
        : 28,
    humidity:
      typeof current.relative_humidity_2m === "number"
        ? Math.round(current.relative_humidity_2m)
        : 58,
    rainProbability: Math.round(rainProb),
    windSpeed:
      typeof current.wind_speed_10m === "number"
        ? Math.round(current.wind_speed_10m * 10) / 10
        : undefined,
    condition: describeWmoCode(current.weather_code),
    locationName:
      locationName ??
      (isFallback
        ? DEFAULT_COORDS.locationName
        : `${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`),
    latitude,
    longitude,
    isFallback,
    fetchedAt: new Date().toISOString(),
  };
}

export function getFallbackWeather(): WeatherData {
  return {
    temperature: 26,
    humidity: 62,
    rainProbability: 20,
    windSpeed: 9.5,
    condition: "Partly Cloudy",
    locationName: DEFAULT_COORDS.locationName,
    latitude: DEFAULT_COORDS.latitude,
    longitude: DEFAULT_COORDS.longitude,
    isFallback: true,
    fetchedAt: new Date().toISOString(),
  };
}
