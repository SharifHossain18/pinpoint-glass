let currentLocation = null;
let currentAddress = '';

function getLocation() {
    if (!navigator.geolocation) {
        showToast('Geolocation is not supported by your browser');
        return;
    }

    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const locateBtn = document.getElementById('locateBtn');

    statusDot.className = 'pulse-dot loading';
    statusText.textContent = 'Getting location...';
    locateBtn.disabled = true;

    const options = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
        onLocationSuccess,
        onLocationError,
        options
    );
}

function onLocationSuccess(position) {
    const { latitude, longitude, accuracy, altitude, speed, heading } = position.coords;
    
    currentLocation = { latitude, longitude, accuracy, altitude, speed, heading };

    document.getElementById('latitude').textContent = latitude.toFixed(6);
    document.getElementById('longitude').textContent = longitude.toFixed(6);
    document.getElementById('accuracy').textContent = accuracy ? `±${Math.round(accuracy)}m` : '--';
    document.getElementById('altitude').textContent = altitude ? `${Math.round(altitude)}m` : '--';

    if (speed !== null && speed > 0) {
        const speedKmh = (speed * 3.6).toFixed(1);
        document.getElementById('speedValue').textContent = `${speedKmh} km/h`;
    }

    if (heading !== null && heading >= 0) {
        const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        const index = Math.round(heading / 45) % 8;
        document.getElementById('headingValue').textContent = `${directions[index]} (${Math.round(heading)}°)`;
    }

    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const locateBtn = document.getElementById('locateBtn');

    statusDot.className = 'pulse-dot active';
    statusText.textContent = `Location found (±${Math.round(accuracy)}m)`;
    locateBtn.disabled = false;

    document.getElementById('copyBtn').disabled = false;
    document.getElementById('shareBtn').disabled = false;
    document.getElementById('mapsBtn').disabled = false;

    fetchAddress(latitude, longitude);
}

function onLocationError(error) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const locateBtn = document.getElementById('locateBtn');

    statusDot.className = 'pulse-dot';
    locateBtn.disabled = false;

    switch(error.code) {
        case error.PERMISSION_DENIED:
            statusText.textContent = 'Permission denied';
            showToast('Please allow location access to use PinPoint');
            break;
        case error.POSITION_UNAVAILABLE:
            statusText.textContent = 'Location unavailable';
            showToast('Location information is unavailable');
            break;
        case error.TIMEOUT:
            statusText.textContent = 'Request timed out';
            showToast('Location request timed out. Try again.');
            break;
        default:
            statusText.textContent = 'Error occurred';
            showToast('An error occurred while getting location');
    }
}

async function fetchAddress(lat, lon) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
        
        const response = await fetch(url, {
            headers: {
                'Accept-Language': 'en',
                'User-Agent': 'PinPoint-App/1.0'
            }
        });

        if (!response.ok) throw new Error('API request failed');

        const data = await response.json();
        
        let address = '';
        
        if (data.display_name) {
            address = data.display_name;
        } else if (data.address) {
            const addr = data.address;
            const parts = [];
            
            if (addr.road) parts.push(addr.road);
            if (addr.house_number) parts.unshift(addr.house_number);
            if (addr.suburb) parts.push(addr.suburb);
            if (addr.city || addr.town || addr.village) {
                parts.push(addr.city || addr.town || addr.village);
            }
            if (addr.state) parts.push(addr.state);
            if (addr.country) parts.push(addr.country);
            
            address = parts.join(', ');
        }

        currentAddress = address || 'Address not found';
        document.getElementById('addressText').textContent = currentAddress;

    } catch (error) {
        console.error('Reverse geocoding error:', error);
        document.getElementById('addressText').textContent = 'Address lookup failed';
        currentAddress = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
}

async function copyAddress() {
    if (!currentLocation) return;

    const text = currentAddress || `${currentLocation.latitude}, ${currentLocation.longitude}`;
    
    try {
        await navigator.clipboard.writeText(text);
        showToast('Address copied to clipboard');
    } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('Address copied to clipboard');
    }
}

async function shareLocation() {
    if (!currentLocation) return;

    const { latitude, longitude } = currentLocation;
    const text = currentAddress || `${latitude}, ${longitude}`;
    const url = `https://maps.google.com/?q=${latitude},${longitude}`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: 'My Location - PinPoint',
                text: text,
                url: url
            });
        } catch (err) {
            if (err.name !== 'AbortError') {
                showToast('Share cancelled or failed');
            }
        }
    } else {
        copyAddress();
    }
}

function openInMaps() {
    if (!currentLocation) return;

    const { latitude, longitude } = currentLocation;
    const url = `https://maps.google.com/?q=${latitude},${longitude}`;
    window.open(url, '_blank');
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
}
