import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Healthcheck & status endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'OpenMargot',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Proxy for geocoding / weather if client prefers backend routing
app.get('/api/weather', async (req, res) => {
  const city = req.query.city || 'Paris';
  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=fr&format=json`);
    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      return res.status(404).json({ error: 'Ville introuvable' });
    }
    const { latitude, longitude, name } = geoData.results[0];
    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`);
    const weatherData = await weatherRes.json();
    res.json({ city: name, current: weatherData.current });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la récupération météo' });
  }
});

// Serve production frontend assets if built
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('OpenMargot Backend Server is running. Run `npm run dev` to start Vite frontend.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`✨ OpenMargot server running on http://localhost:${PORT}`);
});
