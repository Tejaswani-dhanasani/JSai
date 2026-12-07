const LOCATION_DATA_URL = `${import.meta.env.BASE_URL}data/locations/`;

let statesRequest;
const locationRequests = new Map();

export function fetchIndianStates() {
  if (!statesRequest) {
    statesRequest = fetch(`${LOCATION_DATA_URL}states.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`State data request failed with status ${response.status}`);
        return response.json();
      })
      .then((states) => {
        if (!Array.isArray(states) || states.length === 0) {
          throw new Error('The state data file is empty or invalid.');
        }
        return states;
      })
      .catch((error) => {
        statesRequest = null;
        throw error;
      });
  }
  return statesRequest;
}

export function fetchIndianLocationState(stateCode) {
  if (!/^\d+$/.test(stateCode)) {
    return Promise.reject(new Error('A valid state code is required to load location data.'));
  }

  if (!locationRequests.has(stateCode)) {
    const request = fetch(`${LOCATION_DATA_URL}state-${encodeURIComponent(stateCode)}.json.gz`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Location data request failed with status ${response.status}`);
        }
        if (!response.body) throw new Error('The location data response has no content.');
        const alreadyDecoded = (response.headers.get('content-encoding') || '')
          .toLowerCase()
          .includes('gzip');
        if (!alreadyDecoded && typeof DecompressionStream !== 'function') {
          throw new Error('This browser cannot decompress the location data file.');
        }

        const body = alreadyDecoded
          ? response.body
          : response.body.pipeThrough(new DecompressionStream('gzip'));
        const decompressed = new Response(body);
        const data = await decompressed.json();
        if (data.code !== stateCode || !Array.isArray(data.districts)) {
          throw new Error('The location data file is invalid.');
        }
        return data;
      })
      .catch((error) => {
        locationRequests.delete(stateCode);
        throw error;
      });
    locationRequests.set(stateCode, request);
  }

  return locationRequests.get(stateCode);
}
