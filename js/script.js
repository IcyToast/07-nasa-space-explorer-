// Find our date picker inputs on the page
const startInput = document.getElementById('startDate');
const endInput = document.getElementById('endDate');
const gallery = document.getElementById('gallery');
const getImagesButton = document.querySelector('.filters button');
const spaceFactText = document.getElementById('spaceFactText');
const apiKey = 'ZRLKwtqJ1N0C5ceVEl4iSzp25W6RZ4WWFRwYNRUH';
let currentDisplayItems = [];

// Facts shown in the random fact area.
const spaceFacts = [
	'One day on Venus is longer than one year on Venus.',
	'Neutron stars can spin more than 600 times each second.',
	'Light from the Sun takes about 8 minutes to reach Earth.',
	'Jupiter has the shortest day of any planet: about 10 hours.',
	'The footprints left by Apollo astronauts can last for millions of years on the Moon.',
	'Saturn is so low in density that it would float in a giant ocean of water.'
];

// Call the setupDateInputs function from dateRange.js
// This sets up the date pickers to:
// - Default to a range of 9 days (from 9 days ago to today)
// - Restrict dates to NASA's image archive (starting from 1995)
setupDateInputs(startInput, endInput);

// Show a message in the gallery while loading or if there is an issue.
function showMessage(message) {
	gallery.innerHTML = `
		<div class="placeholder">
			<div class="placeholder-icon">🔭</div>
			<p>${message}</p>
		</div>
	`;
}

function getModalElement() {
	let modal = document.getElementById('apodModal');

	if (!modal) {
		// Create modal once so we can reuse it for every clicked gallery card.
		modal = document.createElement('div');
		modal.id = 'apodModal';
		modal.className = 'modal hidden';
		modal.innerHTML = `
			<div class="modal-backdrop" data-close-modal="true"></div>
			<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
				<button class="modal-close" id="modalCloseButton" aria-label="Close">&times;</button>
				<div id="modalBody"></div>
			</div>
		`;
		document.body.appendChild(modal);
	}

	return modal;
}

function openModal(item) {
	const modal = getModalElement();
	const modalBody = modal.querySelector('#modalBody');
	const modalImageUrl = item.media_type === 'image' ? (item.hdurl || item.url) : (item.thumbnail_url || '');

	const mediaMarkup = modalImageUrl
		? `<img class="modal-image" src="${modalImageUrl}" alt="${item.title}" />`
		: '<div class="modal-media-placeholder">No image preview available.</div>';

	const videoLinkMarkup = item.media_type === 'video'
		? `<p><a class="video-link" href="${item.url}" target="_blank" rel="noopener noreferrer">Open video in a new tab</a></p>`
		: '';

	modalBody.innerHTML = `
		${mediaMarkup}
		<h2 id="modalTitle">${item.title}</h2>
		<p class="modal-date">${item.date}</p>
		${videoLinkMarkup}
		<p class="modal-explanation">${item.explanation}</p>
	`;

	modal.classList.remove('hidden');
	document.body.classList.add('modal-open');
}

function closeModal() {
	const modal = document.getElementById('apodModal');

	if (!modal) {
		return;
	}

	modal.classList.add('hidden');
	document.body.classList.remove('modal-open');
}

// Pick a new random fact when the app loads.
function showRandomSpaceFact() {
	if (!spaceFactText) {
		return;
	}

	const randomIndex = Math.floor(Math.random() * spaceFacts.length);
	spaceFactText.textContent = spaceFacts[randomIndex];
}

// Create one APOD card with media (image or video link), title, and date.
function createApodCard(item, index) {
	const mediaMarkup = item.media_type === 'video'
		? `
			<div class="media-frame media-frame-video">
				<a class="video-link" href="${item.url}" target="_blank" rel="noopener noreferrer">Watch video</a>
			</div>
		`
		: `
			<div class="media-frame">
				<img src="${item.url}" alt="${item.title}" />
			</div>
		`;

	return `
		<article class="gallery-item" data-index="${index}">
			${mediaMarkup}
			<p><strong>${item.title}</strong></p>
			<p>${item.date}</p>
		</article>
	`;
}

async function loadApodImages() {
	const startDate = startInput.value;
	const endDate = endInput.value;

	if (!startDate || !endDate) {
		showMessage('Please choose both a start date and end date.');
		return;
	}

	if (startDate > endDate) {
		showMessage('Start date must be before or equal to end date.');
		return;
	}

	showMessage('Loading NASA images...');

	try {
		const url = `https://api.nasa.gov/planetary/apod?api_key=${apiKey}&start_date=${startDate}&end_date=${endDate}`;
		const response = await fetch(url);

		if (!response.ok) {
			throw new Error(`Request failed with status ${response.status}`);
		}

		const data = await response.json();

		// Keep only APOD entries we can display in the gallery.
		const displayItems = data
			.filter((item) => item.media_type === 'image' || item.media_type === 'video')
			.sort((a, b) => a.date.localeCompare(b.date));

		currentDisplayItems = displayItems;

		if (displayItems.length === 0) {
			showMessage('No APOD items found for this date range. Try another range.');
			return;
		}

		gallery.innerHTML = displayItems.map((item, index) => createApodCard(item, index)).join('');
	} catch (error) {
		console.error('Error loading APOD data:', error);
		showMessage('Could not load NASA images right now. Please try again.');
	}
}

gallery.addEventListener('click', (event) => {
	if (event.target.closest('.video-link')) {
		return;
	}

	const clickedCard = event.target.closest('.gallery-item');

	if (!clickedCard) {
		return;
	}

	const selectedIndex = Number(clickedCard.dataset.index);
	const selectedItem = currentDisplayItems[selectedIndex];

	if (!selectedItem) {
		return;
	}

	openModal(selectedItem);
});

document.addEventListener('click', (event) => {
	const clickedCloseElement = event.target.closest('[data-close-modal="true"], #modalCloseButton');

	if (clickedCloseElement) {
		closeModal();
	}
});

document.addEventListener('keydown', (event) => {
	if (event.key === 'Escape') {
		closeModal();
	}
});

// Update results whenever dates are changed.
startInput.addEventListener('change', loadApodImages);
endInput.addEventListener('change', loadApodImages);

// Also support the button click.
getImagesButton.addEventListener('click', loadApodImages);

// Show a random fact each time the page loads/refeshes.
showRandomSpaceFact();

// Load initial images from the default date range.
loadApodImages();
