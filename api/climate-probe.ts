const SOS_TOKEN_ID = 735028557;
const TREASURY_ADDRESS = 'JPKARPW7WYNGDVEQ3BVVB6HDGUQ27X7J7IOAMPC5NWIKARJLWSLAD3URKA';

async function fetchJsonSafe(url: string, timeoutMs: number = 10000): Promise<any | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'SOSPlanet-ClimateProbe/1.0' },
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const body = req.method === 'POST'
    ? (typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {}))
    : {};

  const rawLat = req.query?.lat ?? body.lat ?? -3.46;
  const rawLng = req.query?.lng ?? body.lng ?? -62.21;
  const region = String(req.query?.region ?? body.region ?? 'Amazônia (Base SOSPlanet)').trim().slice(0, 80);

  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'Coordenadas inválidas. Informe lat (-90 a 90) e lng (-180 a 180).' });
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,soil_moisture_0_to_1cm`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5,carbon_monoxide,european_aqi`;
  const nasaUrl = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25';
  const algoUrl = `https://testnet-idx.algonode.cloud/v2/accounts/${TREASURY_ADDRESS}`;

  const [weatherData, airData, nasaData, algoData] = await Promise.all([
    fetchJsonSafe(weatherUrl),
    fetchJsonSafe(airUrl),
    fetchJsonSafe(nasaUrl),
    fetchJsonSafe(algoUrl)
  ]);

  const weather = weatherData?.current ? {
    temperatureC: weatherData.current.temperature_2m ?? null,
    humidityPercent: weatherData.current.relative_humidity_2m ?? null,
    precipitationMm: weatherData.current.precipitation ?? null,
    windSpeedKmh: weatherData.current.wind_speed_10m ?? null,
    soilMoisture: weatherData.current.soil_moisture_0_to_1cm ?? null,
    observedAt: weatherData.current.time ?? null
  } : null;

  const airQuality = airData?.current ? {
    pm25: airData.current.pm2_5 ?? null,
    carbonMonoxide: airData.current.carbon_monoxide ?? null,
    europeanAqi: airData.current.european_aqi ?? null,
    observedAt: airData.current.time ?? null
  } : null;

  const rawEvents = Array.isArray(nasaData?.events) ? nasaData.events : [];
  const summaryByCategory: Record<string, number> = {};
  const recentAlerts = rawEvents.slice(0, 8).map((ev: any) => {
    const category = String(ev?.categories?.[0]?.title || 'Outros');
    summaryByCategory[category] = (summaryByCategory[category] || 0) + 1;
    const lastGeo = Array.isArray(ev?.geometry) ? ev.geometry[ev.geometry.length - 1] : null;
    return {
      id: ev?.id || null,
      title: ev?.title || 'Evento ambiental',
      category,
      date: lastGeo?.date || null,
      coordinates: lastGeo?.coordinates || null
    };
  });

  // Conta todas as categorias nos 25 eventos abertos
  const totalByCategory: Record<string, number> = {};
  for (const ev of rawEvents) {
    const cat = String(ev?.categories?.[0]?.title || 'Outros');
    totalByCategory[cat] = (totalByCategory[cat] || 0) + 1;
  }

  let sosBalance: number | null = null;
  if (algoData?.account?.assets && Array.isArray(algoData.account.assets)) {
    const asset = algoData.account.assets.find((a: any) => (a['asset-id'] || a.id) === SOS_TOKEN_ID);
    sosBalance = asset ? Number(asset.amount || 0) : 0;
  }

  const wildfireCount = totalByCategory['Wildfires'] || 0;
  const aqi = airQuality?.europeanAqi ?? null;
  const soil = weather?.soilMoisture ?? null;

  const reasons: string[] = [];
  let status: 'Saudável' | 'Sob Observação' | 'Alerta' = 'Saudável';

  if (aqi !== null && aqi >= 60) {
    status = 'Alerta';
    reasons.push(`Qualidade do ar elevada (AQI ${aqi})`);
  } else if (aqi !== null && aqi >= 40) {
    status = 'Sob Observação';
    reasons.push(`Qualidade do ar moderada (AQI ${aqi})`);
  }

  if (soil !== null && soil < 0.15) {
    status = status === 'Saudável' ? 'Sob Observação' : status;
    reasons.push(`Umidade superficial do solo baixa (${soil})`);
  }

  if (wildfireCount >= 10) {
    status = 'Alerta';
    reasons.push(`${wildfireCount} focos de incêndio ativos registrados pela NASA EONET`);
  } else if (wildfireCount > 0 && status === 'Saudável') {
    status = 'Sob Observação';
    reasons.push(`${wildfireCount} foco(s) de incêndio ativo(s) no monitoramento global NASA EONET`);
  }

  return res.status(200).json({
    ok: true,
    checkedAt: new Date().toISOString(),
    region,
    coordinates: { lat, lng },
    status,
    reasons,
    sourcesOnline: {
      openMeteoWeather: Boolean(weather),
      openMeteoAirQuality: Boolean(airQuality),
      nasaEonet: Boolean(nasaData),
      algorandTestnet: sosBalance !== null
    },
    weather,
    airQuality,
    nasaEvents: {
      totalOpenSampled: rawEvents.length,
      byCategory: totalByCategory,
      recentAlerts
    },
    algorand: {
      network: 'testnet',
      assetId: SOS_TOKEN_ID,
      treasuryAddress: TREASURY_ADDRESS,
      sosBalance
    }
  });
}
