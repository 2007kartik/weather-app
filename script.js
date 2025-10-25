// --- Configuration ---
// Your OpenWeatherMap API Key
const API_KEY = '6e31f2c28fd85ea816313cabf2dca341'; 
let currentUnit = 'metric'; // 'metric' for Celsius, 'imperial' for Fahrenheit

// --- DOM Element Selection ---
const cityInput = document.getElementById('city-input');
const searchButton = document.getElementById('search-button');
const weatherDisplay = document.getElementById('weather-display');
const messageElement = document.getElementById('message');
const unitToggleButton = document.getElementById('unit-toggle');

const locationName = document.getElementById('location-name');
const weatherIcon = document.getElementById('weather-icon');
const temperatureElement = document.getElementById('temperature');
const descriptionElement = document.getElementById('description');
const feelsLikeElement = document.getElementById('feels-like');
const humidityElement = document.getElementById('humidity');
const windSpeedElement = document.getElementById('wind-speed');
const uvIndexElement = document.getElementById('uv-index');
const hourlyForecastContainer = document.getElementById('hourly-forecast');


// --- Helper Functions ---

/**
 * Displays an error or status message and hides the weather display.
 * @param {string} message The message to display.
 * @param {boolean} isError True if it's a true error, false for status/info.
 */
function displayMessage(message, isError = false) {
    messageElement.innerHTML = `
        <div class="flex items-center justify-center gap-3">
            ${isError ? 
                '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>' :
                '<div class="loading-spinner"></div>'
            }
            <span>${message}</span>
        </div>
    `;
    messageElement.classList.remove('hidden');
    weatherDisplay.classList.add('hidden');
    
    // Adjust color based on message type
    if (isError) {
        messageElement.classList.remove('text-blue-300');
        messageElement.classList.add('text-red-400');
    } else {
        messageElement.classList.remove('text-red-400');
        messageElement.classList.add('text-blue-300');
    }
}

/**
 * Gets the correct unit symbols for the current unit setting.
 * @returns {object} Object with temperature, speed, and toggle button text.
 */
function getUnitSymbols() {
    return currentUnit === 'metric' 
        ? { temp: '°C', speed: 'm/s', toggleName: 'Switch to °F' } 
        : { temp: '°F', speed: 'mph', toggleName: 'Switch to °C' };
}

/**
 * Updates the body's background color based on weather conditions for a visual theme.
 * @param {string} mainCondition The main weather condition (e.g., 'Rain', 'Clouds').
 * @param {string} iconCode The OpenWeatherMap icon code to check day/night.
 */
function updateBackground(mainCondition, iconCode) {
    const body = document.body;
    let gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    const isDay = iconCode.endsWith('d'); // 'd' for day, 'n' for night

    if (mainCondition.includes('Clear')) {
        gradient = isDay ? 
            'linear-gradient(135deg, #4A90E2 0%, #5DC2C7 100%)' : 
            'linear-gradient(135deg, #102B4F 0%, #1F3A5F 100%)';
    } else if (mainCondition.includes('Clouds')) {
        gradient = isDay ? 
            'linear-gradient(135deg, #A9B0C5 0%, #7E8A9E 100%)' : 
            'linear-gradient(135deg, #455A64 0%, #2C3E50 100%)';
    } else if (mainCondition.includes('Rain') || mainCondition.includes('Drizzle')) {
        gradient = 'linear-gradient(135deg, #4F6C7B 0%, #36536B 100%)';
    } else if (mainCondition.includes('Thunderstorm')) {
        gradient = 'linear-gradient(135deg, #343A40 0%, #1C1F24 100%)';
    } else if (mainCondition.includes('Snow')) {
        gradient = 'linear-gradient(135deg, #BDC3C7 0%, #95A5A6 100%)';
    } else if (mainCondition.includes('Mist') || mainCondition.includes('Fog')) {
        gradient = 'linear-gradient(135deg, #95A5A6 0%, #7F8C8D 100%)';
    }

    body.style.background = gradient;
}


// --- Main Data Processing and Display ---

/**
 * Processes the raw OpenWeatherMap data and updates the HTML.
 * @param {object} data The full JSON response from the OpenWeatherMap forecast API.
 */
function displayWeather(data) {
    if (data.cod !== "200") {
        displayMessage(`City not found: ${data.message || 'Unknown error'}`, true);
        return;
    }

    const units = getUnitSymbols();
    const city = data.city.name;
    const country = data.city.country;

    // --- Current Conditions (First item in the list is the current or near-current forecast) ---
    const current = data.list[0];
    const temp = Math.round(current.main.temp);
    const mainCondition = current.weather[0].main; // e.g., 'Clouds'
    const description = current.weather[0].description; // e.g., 'overcast clouds'
    const iconCode = current.weather[0].icon;
    const feelsLike = Math.round(current.main.feels_like);
    const humidity = current.main.humidity;
    const windSpeed = currentUnit === 'metric' ? (current.wind.speed * 3.6).toFixed(1) : current.wind.speed.toFixed(1); // Convert m/s to km/h if metric
    
    // Update main display
    locationName.textContent = `${city}, ${country}`;
    weatherIcon.src = `http://openweathermap.org/img/wn/${iconCode}@4x.png`;
    weatherIcon.alt = description;
    temperatureElement.textContent = `${temp}${units.temp}`;
    descriptionElement.textContent = description;
    
    // Update detailed stats
    feelsLikeElement.textContent = `${feelsLike}${units.temp}`;
    humidityElement.textContent = `${humidity}%`;
    windSpeedElement.textContent = `${windSpeed} ${units.speed}`;
    uvIndexElement.textContent = '--'; // Still a placeholder
    
    // Update background style
    updateBackground(mainCondition, iconCode);

    // --- Hourly Forecast ---
    hourlyForecastContainer.innerHTML = ''; // Clear previous data

    // Get the next 8 hourly forecasts (each item in the list is a 3-hour block)
    const hourlyData = data.list.slice(0, 8); 

    hourlyData.forEach(item => {
        const date = new Date(item.dt * 1000);
        // Display time in user's local format
        const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); 
        const hourTemp = Math.round(item.main.temp);
        const hourIconCode = item.weather[0].icon;
        
        const hourItem = `
            <div class="hourly-item flex-shrink-0 w-28 p-4 text-center rounded-2xl glass-effect transition-all duration-300 hover:bg-white hover:bg-opacity-20 cursor-pointer shadow-lg">
                <p class="text-sm font-medium text-white mb-2">${time}</p>
                <img src="http://openweathermap.org/img/wn/${hourIconCode}.png" alt="${item.weather[0].description}" class="w-14 h-14 mx-auto">
                <p class="text-2xl font-bold text-white mt-2">${hourTemp}${units.temp}</p>
            </div>
        `;
        hourlyForecastContainer.insertAdjacentHTML('beforeend', hourItem);
    });

    // Show the results
    messageElement.classList.add('hidden');
    weatherDisplay.classList.remove('hidden');

    // Update toggle button text
    unitToggleButton.textContent = units.toggleName;
}


// --- API Call Function ---

/**
 * Fetches weather data from the OpenWeatherMap API.
 * @param {string} city The city name or zip code to fetch data for.
 */
function fetchWeatherData(city) {
    // OpenWeatherMap Forecast API endpoint (provides current + 5-day/3-hour forecast)
    const API_URL = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=${currentUnit}&appid=${API_KEY}`;
    
    displayMessage('Fetching weather data...', false);

    fetch(API_URL)
        .then(response => {
            if (!response.ok) {
                // Throw an error with the message from the API response if possible
                return response.json().then(errorData => {
                    // Normalize the error message
                    const msg = errorData.message ? `API Error: ${errorData.message}` : 'City not found or service unavailable.';
                    throw new Error(msg);
                });
            }
            return response.json();
        })
        .then(data => {
            displayWeather(data); 
        })
        .catch(error => {
            // Display generic error message for user
            displayMessage(`An error occurred: ${error.message}. Please check city name.`, true);
            console.error('API Fetch Error:', error);
        });
}


// --- Event Listeners ---

// Search button click handler
searchButton.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherData(city); 
    } else {
        displayMessage('Please enter a valid city name.', true);
    }
});

// Allow search on pressing 'Enter'
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

// Unit Toggle Handler
unitToggleButton.addEventListener('click', () => {
    // Toggle the unit system
    const newUnit = currentUnit === 'metric' ? 'imperial' : 'metric';

    // Get the currently displayed city to re-fetch data
    const city = locationName.textContent.split(',')[0].trim();

    if (city && weatherDisplay.classList.contains('hidden') === false) {
        currentUnit = newUnit; // Set new unit globally
        fetchWeatherData(city); // Re-fetch data
    } else {
        // If no weather is displayed, just update the button text
        currentUnit = newUnit; // Set new unit globally
        unitToggleButton.textContent = getUnitSymbols().toggleName;
        displayMessage('Enter a city name to see the weather!', false);
    }
});


// --- Initial Load ---
// Display a starting message when the page loads
displayMessage('Enter a city name above and click "Get Weather" to start!', false);