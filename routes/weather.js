const express = require('express');
const axios = require('axios');
const router = express.Router();

const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const DEFAULT_CITY = process.env.WEATHER_DEFAULT_CITY || 'Rengat';
const DEFAULT_COUNTRY = process.env.WEATHER_DEFAULT_COUNTRY || 'ID';

// Get current weather for Rengat
router.get('/current', async (req, res) => {
    try {
        const city = req.query.city || DEFAULT_CITY;
        const country = req.query.country || DEFAULT_COUNTRY;
        
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?q=${city},${country}&appid=${WEATHER_API_KEY}&units=metric`
        );

        const weatherData = {
            location: {
                city: response.data.name,
                country: response.data.sys.country,
                coordinates: {
                    lat: response.data.coord.lat,
                    lon: response.data.coord.lon
                }
            },
            weather: {
                main: response.data.weather[0].main,
                description: response.data.weather[0].description,
                icon: response.data.weather[0].icon,
                id: response.data.weather[0].id
            },
            temperature: {
                current: Math.round(response.data.main.temp),
                feels_like: Math.round(response.data.main.feels_like),
                min: Math.round(response.data.main.temp_min),
                max: Math.round(response.data.main.temp_max)
            },
            humidity: response.data.main.humidity,
            pressure: response.data.main.pressure,
            visibility: response.data.visibility,
            wind: {
                speed: response.data.wind?.speed || 0,
                direction: response.data.wind?.deg || 0
            },
            clouds: response.data.clouds?.all || 0,
            sunrise: new Date(response.data.sys.sunrise * 1000).toISOString(),
            sunset: new Date(response.data.sys.sunset * 1000).toISOString(),
            timezone: response.data.timezone,
            timestamp: new Date().toISOString()
        };

        res.json({
            success: true,
            data: weatherData,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Weather API error:', error.message);
        
        // Return mock data for Rengat if API fails
        res.json({
            success: true,
            data: getMockWeatherData(),
            mock: true,
            timestamp: new Date().toISOString()
        });
    }
});

// Get weather forecast
router.get('/forecast', async (req, res) => {
    try {
        const city = req.query.city || DEFAULT_CITY;
        const country = req.query.country || DEFAULT_COUNTRY;
        
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city},${country}&appid=${WEATHER_API_KEY}&units=metric`
        );

        const forecastData = response.data.list.slice(0, 8).map(item => ({
            datetime: new Date(item.dt * 1000).toISOString(),
            temperature: {
                temp: Math.round(item.main.temp),
                feels_like: Math.round(item.main.feels_like),
                min: Math.round(item.main.temp_min),
                max: Math.round(item.main.temp_max)
            },
            weather: {
                main: item.weather[0].main,
                description: item.weather[0].description,
                icon: item.weather[0].icon
            },
            humidity: item.main.humidity,
            wind: {
                speed: item.wind?.speed || 0,
                direction: item.wind?.deg || 0
            },
            clouds: item.clouds?.all || 0
        }));

        res.json({
            success: true,
            data: {
                city: response.data.city.name,
                country: response.data.city.country,
                forecast: forecastData
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Weather forecast API error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Get weather by coordinates (for geolocation)
router.get('/coordinates', async (req, res) => {
    try {
        const { lat, lon } = req.query;
        
        if (!lat || !lon) {
            return res.status(400).json({
                success: false,
                error: 'Latitude and longitude are required',
                timestamp: new Date().toISOString()
            });
        }

        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`
        );

        const weatherData = {
            location: {
                city: response.data.name,
                country: response.data.sys.country,
                coordinates: { lat: parseFloat(lat), lon: parseFloat(lon) }
            },
            weather: {
                main: response.data.weather[0].main,
                description: response.data.weather[0].description,
                icon: response.data.weather[0].icon,
                id: response.data.weather[0].id
            },
            temperature: {
                current: Math.round(response.data.main.temp),
                feels_like: Math.round(response.data.main.feels_like),
                min: Math.round(response.data.main.temp_min),
                max: Math.round(response.data.main.temp_max)
            },
            humidity: response.data.main.humidity,
            pressure: response.data.main.pressure,
            wind: {
                speed: response.data.wind?.speed || 0,
                direction: response.data.wind?.deg || 0
            },
            timestamp: new Date().toISOString()
        };

        res.json({
            success: true,
            data: weatherData,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Weather coordinates API error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Mock weather data for Rengat, Riau
function getMockWeatherData() {
    return {
        location: {
            city: 'Rengat',
            country: 'ID',
            coordinates: { lat: -0.3667, lon: 102.5167 }
        },
        weather: {
            main: 'Clouds',
            description: 'scattered clouds',
            icon: '03d',
            id: 802
        },
        temperature: {
            current: 28,
            feels_like: 32,
            min: 26,
            max: 30
        },
        humidity: 75,
        pressure: 1013,
        visibility: 10000,
        wind: { speed: 2.5, direction: 180 },
        clouds: 40,
        sunrise: new Date().toISOString(),
        sunset: new Date().toISOString(),
        timezone: 25200,
        timestamp: new Date().toISOString()
    };
}

module.exports = router;
