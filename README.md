# Netflix Clone

A high-fidelity, responsive Netflix clone application built with **Vanilla JavaScript**, **CSS3**, and **HTML5**. It features real-time movie data, user authentication via Firebase, and a premium "dark mode" aesthetic.

![Netflix Clone Preview](https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg)

## Features

- **Authentication**: Secure Sign Up and Sign In using **Firebase Authentication**.
- **Real-time Data**: Fetches movies, genres, and details dynamically from the `imdbapi.dev` API.
- **Interactive UI**:
  - **Netflix-Style Sliders**: Smooth horizontal scrolling for movie rows.
  - **Hero Section**: Immersive full-screen background with video/image capability.
  - **Modal Views**: Detailed movie information (Cast, Directors, Plot) in a focused overlay.
- **Search**: Instant client-side search with autocomplete.
- **Offline Support**: Progressive Web App (PWA) features with Service Worker caching for offline access.
- **Responsive Design**: Fully optimized for Desktop, Tablet, and Mobile.

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend as a Service**: Firebase (Authentication, Hosting)
- **API**: [imdbapi.dev](https://imdbapi.dev)
- **Icons**: Font Awesome 6
- **Fonts**: Inter (Google Fonts)

## Setup & Running

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd netflix-clone
   ```

2. **Serve the application**:
   Since this uses ES Modules and Service Workers, it must be served via a local server (not just opening the file).
   
   Using VS Code "Live Server" extension is recommended.
   
   OR with Python:
   ```bash
   python -m http.server 8000
   ```
   
   OR with Node's `http-server`:
   ```bash
   npx http-server .
   ```

3. **Open in Browser**:
   Navigate to `http://localhost:8000` (or the port provided by your server).

## Project Structure

```
├── index.html      # Main application structure
├── style.css       # Global styles, variables, and animations
├── script.js       # Core application logic, API handling, and Auth
├── sw.js           # Service Worker for offline caching
└── README.md       # Project documentation
```

## Contributing

1. Fork the project.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

## License

Distributed under the MIT License. See `LICENSE` for more information.
