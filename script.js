console.log("✅ script.js loaded successfully");

// ============================
// 🌦️ Weather & Hazard Tracker (Fixed Version)
// ============================

// 🔑 API Key
const apiKey = "de8b290181b5a3c0fc7558f44fb042d4"; // Replace this with your active key

// 🌍 Globals
let map, marker, circle;
const recentSearchesKey = "recentCities";

// ============================
// 📍 Get Weather by Current Location
// ============================

async function getWeatherByLocation(lat, lon) {
  const resultEl = document.getElementById("result");
  const forecastEl = document.getElementById("forecastContainer");

  try {
    resultEl.innerHTML = `<p>Fetching your local weather...</p>`;
    forecastEl.innerHTML = "";

    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );
    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );

    if (!weatherRes.ok || !forecastRes.ok) throw new Error("Location data not found");

    const weatherData = await weatherRes.json();
    const forecastData = await forecastRes.json();

    // ---- Display current weather ----
    const { name, main, weather, wind } = weatherData;
    resultEl.innerHTML = `
      <h2>${name || "Your Location"}</h2>
      <p><i class="wi wi-owm-${weather[0].id}"></i> ${weather[0].description}</p>
      <p>🌡️ Temperature: ${main.temp}°C</p>
      <p>💧 Humidity: ${main.humidity}%</p>
      <p>🌬️ Wind Speed: ${wind.speed} m/s</p>
    `;

    // ---- Display 5-day forecast ----
    const dailyData = forecastData.list.filter((_, i) => i % 8 === 0).slice(0, 5);
    forecastEl.innerHTML = dailyData
      .map(item => {
        const date = new Date(item.dt_txt);
        const icon = `wi wi-owm-${item.weather[0].id}`;
        return `
          <div class="forecast-card">
            <h3>${date.toDateString()}</h3>
            <i class="${icon} animated-icon"></i>
            <p>${item.weather[0].description}</p>
            <p>🌡️ ${item.main.temp}°C</p>
          </div>
        `;
      })
      .join("");

    updateMap(lat, lon, name || "Your Location");
  } catch (error) {
    console.error("Error fetching location weather:", error);
    resultEl.innerHTML = `<p>⚠️ Could not fetch local weather. Please try again.</p>`;
    forecastEl.innerHTML = "";
  }
}

// ============================
// 🧭 Automatically Fetch on Page Load
// ============================

window.addEventListener("load", () => {
  renderRecentCities(); // keep your old recent search list

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        getWeatherByLocation(latitude, longitude);
      },
      err => {
        console.warn("Geolocation error:", err);
        document.getElementById("result").innerHTML =
          `<p>⚠️ Location access denied. Please search manually.</p>`;
      }
    );
  } else {
    document.getElementById("result").innerHTML =
      `<p>⚠️ Geolocation not supported by your browser.</p>`;
  }
});


// ============================
// 🗺️ Interactive Map
// ============================
function updateMap(lat, lon, cityName = "Location") {
  const mapEl = document.getElementById("map");

  if (!map) {
    map = L.map(mapEl).setView([lat, lon], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
  }

  if (marker) map.removeLayer(marker);
  if (circle) map.removeLayer(circle);

  marker = L.marker([lat, lon]).addTo(map).bindPopup(`${cityName}`).openPopup();
  circle = L.circle([lat, lon], { radius: 10000, color: "blue", fillOpacity: 0.2 }).addTo(map);

  map.setView([lat, lon], 8);
}

// ============================
// 💾 Recent Searches
// ============================
function saveCity(city) {
  let cities = JSON.parse(localStorage.getItem(recentSearchesKey)) || [];
  if (!cities.includes(city)) {
    cities.unshift(city);
    if (cities.length > 5) cities.pop();
    localStorage.setItem(recentSearchesKey, JSON.stringify(cities));
  }
  renderRecentCities();
}

function renderRecentCities() {
  const container = document.getElementById("recentSearches");
  const cities = JSON.parse(localStorage.getItem(recentSearchesKey)) || [];

  container.innerHTML =
    cities.length === 0
      ? `<p>No recent searches.</p>`
      : `<h2>Recent Searches</h2><ul>${cities
          .map(city => `<li onclick="searchCity('${city}')">${city}</li>`)
          .join("")}</ul>`;
}

function searchCity(city) {
  document.getElementById("cityInput").value = city;
  getWeather();
}// ============================
// 🌤️ Get Weather by City Name
// ============================
document.getElementById("searchBtn").addEventListener("click", () => {
  console.log("🔍 Search button clicked!");
  getWeather();
});

async function getWeather() {
  const city = document.getElementById("cityInput").value.trim();
  const resultEl = document.getElementById("result");
  const forecastEl = document.getElementById("forecastContainer");

  if (!city) {
    resultEl.innerHTML = `<p>⚠️ Please enter a city name.</p>`;
    return;
  }

  try {
    resultEl.innerHTML = `<p>Fetching weather for ${city}...</p>`;
    forecastEl.innerHTML = "";

    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`
    );
    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`
    );

    if (!weatherRes.ok || !forecastRes.ok)
      throw new Error("City not found");

    const weatherData = await weatherRes.json();
    const forecastData = await forecastRes.json();

    const { name, main, weather, wind, coord } = weatherData;
    resultEl.innerHTML = `
      <h2>${name}</h2>
      <p><i class="wi wi-owm-${weather[0].id}"></i> ${weather[0].description}</p>
      <p>🌡️ Temperature: ${main.temp}°C</p>
      <p>💧 Humidity: ${main.humidity}%</p>
      <p>🌬️ Wind Speed: ${wind.speed} m/s</p>
    `;

    const dailyData = forecastData.list.filter((_, i) => i % 8 === 0).slice(0, 5);
    forecastEl.innerHTML = dailyData
      .map(item => {
        const date = new Date(item.dt_txt);
        const icon = `wi wi-owm-${item.weather[0].id}`;
        return `
          <div class="forecast-card">
            <h3>${date.toDateString()}</h3>
            <i class="${icon} animated-icon"></i>
            <p>${item.weather[0].description}</p>
            <p>🌡️ ${item.main.temp}°C</p>
          </div>
        `;
      })
      .join("");

    updateMap(coord.lat, coord.lon, name);
    saveCity(name);
  } catch (error) {
    console.error("Error fetching weather:", error);
    resultEl.innerHTML = `<p>⚠️ Could not fetch weather data. Try another city.</p>`;
  }
}


// ============================
// 🌗 Dark Mode Toggle
// ============================

document.addEventListener("DOMContentLoaded", () => {
  const themeSwitch = document.getElementById("themeSwitch");

  // Load saved theme from localStorage
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-mode");
    themeSwitch.checked = true;
  }

  // Handle toggle
  themeSwitch.addEventListener("change", () => {
    if (themeSwitch.checked) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("theme", "light");
    }
  });
});


// ============================
// 📍 Geolocation on Load
// ============================
window.addEventListener("load", () => {
  renderRecentCities();
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async position => {
        const { latitude, longitude } = position.coords;
        updateMap(latitude, longitude, "Your Location");
      },
      error => console.error("Geolocation error:", error)
    );
  }
});
forecastEl.classList.add('fade-in');
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("searchBtn").addEventListener("click", getWeather);
  renderRecentCities();
});
// ============================
// 🧩 Event Listeners
// ============================

document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ DOM fully loaded, attaching listeners...");
  
  const searchBtn = document.getElementById("searchBtn");
  searchBtn.addEventListener("click", () => {
    console.log("🔍 Search button clicked!");
    getWeather();
  });

  renderRecentCities();

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        getWeatherByLocation(latitude, longitude);
      },
      err => {
        console.warn("⚠️ Geolocation denied", err);
        document.getElementById("result").innerHTML =
          `<p>⚠️ Location access denied. Please search manually.</p>`;
      }
    );
  }
});

