// ─── Shared weather fetch via wttr.in JSON API ───

export function fetchWeather(timeoutMs = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return fetch('https://wttr.in/Seattle?format=j1', { signal: controller.signal })
    .then((res) => {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then((data) => {
      const w = data?.current_condition?.[0];
      if (!w) return null;
      return {
        desc: w.weatherDesc?.[0]?.value || '',
        f: w.temp_F,
        c: w.temp_C,
        wind: `${w.winddir16Point} ${w.windspeedMiles}mph`,
        humidity: `${w.humidity}%`,
      };
    })
    .finally(() => clearTimeout(timeoutId));
}
