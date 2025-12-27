import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyADv3RYEd1jCfPTYgh4S3rkzCbOP9YlCwM",
  authDomain: "planning-with-ai-b03f7.firebaseapp.com",
  projectId: "planning-with-ai-b03f7",
  storageBucket: "planning-with-ai-b03f7.firebasestorage.app",
  messagingSenderId: "660757685278",
  appId: "1:660757685278:web:03c9649b97eda2aa1cba0f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const API_URL = 'https://api.imdbapi.dev/titles';

const $ = (selector) => document.querySelector(selector);
let rowsContainer, allMoviesGrid, searchInput, searchResults, offlineIndicator;
let authModalBackdrop, authModalClose, authForm, authEmail, authPassword;
let authTitle, authToggleLink, authToggleText, authError, profileIconContainer, signInBtn;

let movies = [];
let moviesMap = new Map();
let searchIndex = [];
let page = 1;
let isLoading = false;
let isSignUp = false;

//--------*****user login setup******--------

function setupAuthObserver() {
    onAuthStateChanged(auth, (user) => {
        if (!signInBtn || !profileIconContainer) return;
        
        if (user) {
            signInBtn.style.display = 'none';
            profileIconContainer.style.display = 'block';
            
            const img = profileIconContainer.querySelector('img');
            if(img) {
                img.title = `Signed in as ${user.email}`;
                img.onclick = () => {
                    if(confirm(`Sign out of ${user.email}?`)) {
                        signOut(auth).catch(err => alert(err.message));
                    }
                };
            }
            
            closeAuthModal();
        } else {
            signInBtn.style.display = 'block';
            profileIconContainer.style.display = 'none';
            signInBtn.onclick = openAuthModal;
        }
    });
}
// sign up/login set up functions
function openAuthModal() {
    if (authModalBackdrop) authModalBackdrop.classList.add('active');
    isSignUp = false;
    updateAuthUI();
}

function closeAuthModal() {
    if (authModalBackdrop) authModalBackdrop.classList.remove('active');
    if (authForm) authForm.reset();
}

//Login / Signup form ka UI text update karta hai

function updateAuthUI() {
    if (!authTitle || !authForm) return;
    const btn = authForm.querySelector('button');
    if (isSignUp) {
        authTitle.textContent = 'Sign Up';
        if(btn) btn.textContent = 'Sign Up';
        authToggleText.textContent = 'Already have an account? ';
        authToggleLink.textContent = 'Sign in now.';
    } else {
        authTitle.textContent = 'Sign In';
        if(btn) btn.textContent = 'Sign In';
        authToggleText.textContent = 'New to Netflix? ';
        authToggleLink.textContent = 'Sign up now.';
    }
}

//-----*****Service Worker ( offline support k liye) ko browser mein register karta hai*****------
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered:', reg.scope))
            .catch(err => console.error('SW registration failed:', err));
    });
}
//internet connection status check karne ke liye
function updateOnlineStatus() {
    if (!offlineIndicator) return;
    if (navigator.onLine) {
        offlineIndicator.classList.add('hidden');
    } else {
        offlineIndicator.classList.remove('hidden');
    }
}
//data loading and offline handling system
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

async function fetchMovies(pageToken = '') {
    try {
        let url = API_URL;
        if (pageToken) url += `?card=${pageToken}`;

        const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
        if (!response.ok) throw new Error('Network error');
        const data = await response.json();
        
        let fetchedList = [];
        if (data.titles && Array.isArray(data.titles)) fetchedList = data.titles;
        else if (Array.isArray(data)) fetchedList = data;
        
        return fetchedList;
    } catch (error) {
        console.error('Fetch error:', error);
        return page === 1 ? getMockData() : [];
    }
}
//infinite scrolling ke liye intersection observer
const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !isLoading) {
        loadMoreMovies();
    }
}, { rootMargin: '200px' });

async function loadMoreMovies() {
    isLoading = true;
    if ($('#loader')) $('#loader').textContent = 'Loading more...';
    
    const newMovies = await fetchMovies(); 
    
    if (newMovies.length === 0) {
        if ($('#loader')) $('#loader').textContent = 'No more movies.';
        return;
    }

    processMovies(newMovies);
    renderGrid(newMovies);
    
    page++;
    isLoading = false;
}
// adding new movies to the main list and search index
function processMovies(newMovies) {
    newMovies.forEach(movie => {
        if (!moviesMap.has(movie.id)) {
            movies.push(movie);
            moviesMap.set(movie.id, movie);
            
            const searchable = {
                id: movie.id,
                title: (movie.primaryTitle || movie.originalTitle || '').toLowerCase(),
                year: movie.startYear ? movie.startYear.toString() : ''
            };
            searchIndex.push(searchable);
        }
    });
}
//main ccontroller for the app

async function init() {
    rowsContainer = $('#rows-container');
    allMoviesGrid = $('#all-movies-grid');
    searchInput = $('#search-input');
    searchResults = $('#search-results');
    offlineIndicator = $('#offline-indicator');
    
    authModalBackdrop = $('#auth-modal-backdrop');
    authModalClose = $('#auth-modal-close');
    authForm = $('#auth-form');
    authEmail = $('#auth-email');
    authPassword = $('#auth-password');
    authTitle = $('#auth-title');
    authToggleLink = $('#auth-toggle-link');
    authToggleText = $('#auth-toggle-text');
    authError = $('#auth-error');
    profileIconContainer = $('#profile-icon-container');
    signInBtn = $('#signin-btn');

    setupEventListeners();
    updateOnlineStatus();
    setupAuthObserver();
    
    if(!auth.currentUser) {
         if (signInBtn) signInBtn.style.display = 'block';
    if (profileIconContainer) profileIconContainer.style.display = 'none';
    }
    
    const initialMovies = await fetchMovies();
    processMovies(initialMovies);
    
    if (movies.length === 0) {
        if (rowsContainer) rowsContainer.innerHTML = '<p class="error">Failed to load. Check connection.</p>';
        return;
    }

    const randomMovie = movies[Math.floor(Math.random() * movies.length)];
    renderHero(randomMovie);
    renderRowsMain(movies);
    renderGrid(movies);

    if ($('#loader')) observer.observe($('#loader'));
    
    window.addEventListener('scroll', () => {
        const nav = $('#navbar');
        if (nav) nav.classList.toggle('scrolled', window.scrollY > 50);
    });
}


// function for User interaction, auth, and UI updates
function setupEventListeners() {
    if (authToggleLink) {
        authToggleLink.addEventListener('click', () => {
            isSignUp = !isSignUp;
            updateAuthUI();
        });
    }
// function for Handles login/signup and errors
    if (authForm) {
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = authEmail.value.trim();
            const password = authPassword.value;
            if (authError) authError.style.display = 'none';

            console.log(`Attempting auth for: ${email} (Mode: ${isSignUp ? 'Sign Up' : 'Sign In'})`);

            try {
                if (isSignUp) {
                    await createUserWithEmailAndPassword(auth, email, password);
                } else {
                    await signInWithEmailAndPassword(auth, email, password);
                }
            } catch (error) {
                console.error("Firebase Auth Error:", error);
                if (authError) {
                    const friendlyMsg = formatAuthError(error.code);
                    authError.textContent = friendlyMsg !== 'An error occurred. Please try again later.' 
                        ? friendlyMsg 
                        : `Error: ${error.message.replace('Firebase: ', '')}`;
                    authError.style.display = 'block';
                }
            }
        });
    }

    if (authModalClose) authModalClose.addEventListener('click', closeAuthModal);
    if (authModalBackdrop) authModalBackdrop.addEventListener('click', (e) => { if (e.target === authModalBackdrop) closeAuthModal(); });

    if (searchInput) searchInput.addEventListener('input', handleSearch);
}
// error codes ko user-friendly messages mein convert karta hai
function formatAuthError(code) {
    switch(code) {
        case 'auth/invalid-email': return 'Please enter a valid email address.';
        case 'auth/user-disabled': return 'This user has been disabled.';
        case 'auth/user-not-found': return 'No account found with this email.';
        case 'auth/wrong-password': return 'Incorrect password. Please try again.';
        case 'auth/email-already-in-use': return 'Email is already in use.';
        case 'auth/weak-password': return 'Password should be at least 6 characters.';
        default: return 'An error occurred. Please try again later.';
    }
}
//home page background hero section render 
function renderHero(movie) {
    if (!movie) return;
    const hero = $('#hero');
    const imgUrl = movie.primaryImage?.url || 'https://via.placeholder.com/1920x1080';
    hero.style.backgroundImage = `url('${imgUrl}')`;
    $('#hero-title').textContent = movie.primaryTitle;
    $('#hero-desc').textContent = movie.plot || 'No description.';
    hero.querySelector('.btn-secondary').onclick = () => openModal(movie);
}
// function to render rows of movies based on genre and top rated
function renderRowsMain(list) {
    rowsContainer.innerHTML = '';
    const genres = ["Action", "Drama", "Comedy", "Sci-Fi", "Thriller"];
    genres.forEach(genre => {
        const genreMovies = list.filter(m => m.genres && m.genres.some(g => g.toLowerCase() === genre.toLowerCase()));
        if (genreMovies.length > 0) renderRow(genre, genreMovies);
    });
    
    const topRated = [...list].sort((a, b) => (b.rating?.aggregateRating || 0) - (a.rating?.aggregateRating || 0)).slice(0, 10);
    renderRow("Trending Now", topRated, true);
}
// function to render each row of movies like title, posters and  left/right scroll buttons
function renderRow(title, list, isLarge = false) {
    const rowEl = document.createElement('div');
    rowEl.className = 'row';
    
    const titleEl = document.createElement('h3');
    titleEl.className = 'row-title';
    titleEl.textContent = title;
    rowEl.appendChild(titleEl);
    
    const sliderContainer = document.createElement('div');
    sliderContainer.className = 'slider-container';

    const leftBtn = document.createElement('button');
    leftBtn.className = 'slider-handle left-handle';
    leftBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';

    const rightBtn = document.createElement('button');
    rightBtn.className = 'slider-handle right-handle';
    rightBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';

    const postersEl = document.createElement('div');
    postersEl.className = 'row-posters';
    
    list.forEach(movie => {
        const img = document.createElement('img');
        img.className = `row-poster ${isLarge ? 'row-poster-large' : ''}`;
        img.src = movie.primaryImage?.url || '';
        img.alt = movie.primaryTitle;
        img.loading = 'lazy'; 
        img.onclick = () => openModal(movie);
        postersEl.appendChild(img);
    });

    leftBtn.onclick = () => { postersEl.scrollBy({ left: -window.innerWidth * 0.8, behavior: 'smooth' }); };
    rightBtn.onclick = () => { postersEl.scrollBy({ left: window.innerWidth * 0.8, behavior: 'smooth' }); };
    
    sliderContainer.appendChild(leftBtn);
    sliderContainer.appendChild(postersEl);
    sliderContainer.appendChild(rightBtn);
    
    rowEl.appendChild(sliderContainer);
    rowsContainer.appendChild(rowEl);
}

// function to render all movies in grid  and on click it provides in detailed view
function renderGrid(list) {
    const fragment = document.createDocumentFragment();
    list.forEach(movie => {
        const img = document.createElement('img');
        img.className = 'grid-poster';
        img.src = movie.primaryImage?.url || 'https://via.placeholder.com/300x450';
        img.loading = 'lazy';
        img.onclick = () => openModal(movie);
        fragment.appendChild(img);
    });
    allMoviesGrid.appendChild(fragment);
}
// function to handle search input and display results
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    searchResults.innerHTML = '';
    
    if (!query) {
        searchResults.classList.remove('active');
        return;
    }

    const matches = searchIndex.filter(item => 
        item.title.includes(query) || item.year === query
    ).slice(0, 10); 

    if (matches.length > 0) {
        searchResults.classList.add('active');
        matches.forEach(match => {
            const movie = moviesMap.get(match.id);
            if (movie) {
                const item = document.createElement('div');
                item.className = 'search-item';
                item.innerHTML = `
                    <img src="${movie.primaryImage?.url || ''}" alt="poster">
                    <div>
                        <div style="font-weight:bold;">${movie.primaryTitle}</div>
                        <div style="font-size:12px; color:#aaa;">${movie.startYear}</div>
                    </div>
                `;
                item.onclick = () => {
                    openModal(movie);
                    searchResults.classList.remove('active');
                };
                searchResults.appendChild(item);
            }
        });
    } else {
        searchResults.classList.remove('active');
    }
}
// fetching detailed movie info from its id
async function fetchMovieDetails(id) {
    if (id.startsWith('mock-')) return moviesMap.get(id); 

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            headers: { 'Accept': 'application/json' }
        });
        if (!response.ok) throw new Error('Network err');
        return await response.json();
    } catch (e) {
        return moviesMap.get(id);
    }
}

const modalBackdrop = $('#modal-backdrop');
const modalClose = $('#modal-close');

// fetching and displaying detailed movie info in modal
async function openModal(movie) {
    $('#modal-title').textContent = movie.primaryTitle;
    $('#modal-desc').textContent = movie.plot || 'No description available.';
    $('#modal-year').textContent = movie.startYear || 'N/A';
    $('#modal-runtime').textContent = movie.runtimeSeconds ? `${Math.floor(movie.runtimeSeconds/60)}m` : 'N/A';
    $('#modal-genres').textContent = movie.genres ? movie.genres.join(', ') : 'N/A';
    $('#modal-director').textContent = 'Loading...';
    $('#modal-writers').textContent = 'Loading...';
    $('#modal-cast').textContent = 'Loading...';
    
    const heroImg = $('#modal-image');
    heroImg.style.backgroundImage = `url('${movie.primaryImage?.url || ''}')`;
    
    modalBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden'; 

    const details = await fetchMovieDetails(movie.id);
    if (details) {
        if (details.plot) $('#modal-desc').textContent = details.plot;
        const directors = details.directors ? details.directors.map(d => d.displayName).join(', ') : 'N/A';
        const writers = details.writers ? details.writers.map(w => w.displayName).join(', ') : 'N/A';
        const cast = details.stars ? details.stars.map(s => s.displayName).join(', ') : 'N/A';
        $('#modal-director').textContent = directors;
        $('#modal-writers').textContent = writers;
        $('#modal-cast').textContent = cast;
    }
}
//model(scroll) enable/disable function when page is loaded

function closeModal() {
    modalBackdrop.classList.remove('active');
    document.body.style.overflow = 'auto'; 
}

modalClose.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

//offline mock data
function getMockData() {
    return Array.from({length: 20}).map((_, i) => ({
        id: `mock-${Date.now()}-${i}`,
        primaryTitle: `Offline Movie ${i + 1}`,
        plot: "This content is available even when you are offline.",
        startYear: 2024,
        genres: ["Action", "Sci-Fi"],
        rating: { aggregateRating: 8.5 },
        primaryImage: { url: `https://picsum.photos/seed/${i}/300/450` }
    }));
}

init();