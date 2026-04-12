# Slide AI - AI Presentation Generator

An AI-powered presentation generator where users can describe any topic and get a complete presentation deck with AI-generated content and images.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS |
| Backend | Express + Bun + Vercel AI SDK + Google Gemini |
| Database | SQLite (via `bun:sqlite`) |

## Features

- **AI-Powered Content Generation**: Describe your topic and get slide titles, subtitles, and descriptions
- **AI Image Generation**: Each slide gets a unique, AI-generated image
- **Customizable Slide Count**: Choose 3, 5, 7, or 10 slides
- **Interactive Presentation Viewer**: Navigate slides with keyboard or UI controls
- **PowerPoint Export**: Download your presentation as a .pptx file
- **Persistent Storage**: All presentations are saved in the database
- **Dashboard**: Manage and view all your presentations
- **Dark/Light Mode**: Comfortable viewing experience

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Bun](https://bun.sh/) v1.0+
- Google Generative AI API key — get one at [Google AI Studio](https://aistudio.google.com/apikey)

## Setup

### 1. Install dependencies

```bash
cd slide-ai
npm run install:all
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and add your API key:

```
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
```

## Running the App

### Development mode

```bash
npm run dev
```

This starts both the server (port 3001) and client (port 3000) concurrently.

### Production mode

```bash
# Build frontend
cd client
npm run build

# Start server
cd ../server
bun run src/index.ts
```

### Open the app

Go to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
slide-ai/
├── client/                  # React frontend
│   ├── src/
│   │   ├── App.tsx          # Main app component
│   │   ├── types.ts         # TypeScript types
│   │   ├── services/        # API service layer
│   │   └── index.css        # Tailwind styles
│   └── package.json
├── server/                  # Express backend
│   ├── src/
│   │   ├── index.ts         # Express entry point
│   │   ├── db.ts            # SQLite database layer
│   │   └── routes/
│   │       └── presentation.ts  # API routes + AI integration
│   ├── .env.example         # Environment variable template
│   └── package.json
└── package.json             # Root scripts
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/presentations` | Get all presentations |
| GET | `/api/presentations/:id` | Get a single presentation with slides |
| POST | `/api/presentations` | Generate a new presentation |
| POST | `/api/presentations/:id/slides/:slideId/regenerate-image` | Regenerate a slide image |
| DELETE | `/api/presentations/:id` | Delete a presentation |

## Usage

1. **Create a Presentation**: Enter your topic and select the number of slides
2. **AI Generation**: The AI will generate:
   - Slide titles and subtitles
   - Descriptions for each slide
   - AI-generated images for each slide
3. **View & Navigate**: Use arrow keys or buttons to navigate through slides
4. **Export**: Download your presentation as a PowerPoint file

## Technology Highlights

- **Google Gemini 2.5 Flash**: Fast content generation
- **Structured Output**: Type-safe generation with Zod schemas
- **Image Generation**: AI-generated images for each slide
- **Server-Side Processing**: All AI calls happen on the backend
- **Type-Safe**: Full TypeScript coverage
- **Responsive Design**: Works on desktop and mobile

## License

MIT License - feel free to use this project for your own AI-powered applications!
