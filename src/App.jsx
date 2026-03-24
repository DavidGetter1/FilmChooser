import { useMemo, useState } from 'react';

const STAGE = {
  setup: 'setup',
  handoff: 'handoff',
  entry: 'entry',
  reveal: 'reveal',
};

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseMovieLines(text) {
  if (!text.trim()) return [];
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function removeWatchedMovies(movieList, watchedRaw) {
  const watchedSet = new Set(
    watchedRaw
      .split(',')
      .map((movie) => movie.trim().toLowerCase())
      .filter(Boolean)
  );
  if (watchedSet.size === 0) return movieList;
  return movieList.filter((movie) => !watchedSet.has(movie.toLowerCase()));
}

function App() {
  const [stage, setStage] = useState(STAGE.setup);
  const [participantCount, setParticipantCount] = useState(4);
  const [currentTurn, setCurrentTurn] = useState(1);
  const [draftMovie, setDraftMovie] = useState('');
  const [existingMoviesText, setExistingMoviesText] = useState('');
  const [watchedMovies, setWatchedMovies] = useState('');
  const [setupError, setSetupError] = useState('');
  const [carriedCount, setCarriedCount] = useState(0);
  const [movies, setMovies] = useState([]);
  const [watchOrder, setWatchOrder] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);

  const progressText = useMemo(() => {
    return `Person ${currentTurn} of ${participantCount}`;
  }, [currentTurn, participantCount]);

  const canStart = participantCount >= 1;

  const startSession = (event) => {
    event.preventDefault();
    if (!canStart) return;

    const carriedMovies = parseMovieLines(existingMoviesText);
    const filteredCarriedMovies = removeWatchedMovies(carriedMovies, watchedMovies);

    setSetupError('');
    setMovies(filteredCarriedMovies);
    setCarriedCount(filteredCarriedMovies.length);
    setWatchOrder([]);
    setCurrentTurn(1);
    setDraftMovie('');

    if (participantCount === 0) {
      if (filteredCarriedMovies.length === 0) {
        setSetupError('Add at least one person or some movies from last time.');
        return;
      }
      setWatchOrder(shuffle(filteredCarriedMovies));
      setStage(STAGE.reveal);
      return;
    }

    setStage(STAGE.handoff);
  };

  const submitMovie = (event) => {
    event.preventDefault();
    const movie = draftMovie.trim();
    if (!movie) return;

    const nextMovies = [...movies, movie];
    setMovies(nextMovies);
    setDraftMovie('');

    if (currentTurn === participantCount) {
      setWatchOrder(shuffle(nextMovies));
      setStage(STAGE.reveal);
      return;
    }

    setCurrentTurn((prev) => prev + 1);
    setStage(STAGE.handoff);
  };

  const startRevealReshuffle = () => {
    setWatchOrder(shuffle(movies));
  };

  const copyList = () => {
    const text = watchOrder.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const resetAll = () => {
    setStage(STAGE.setup);
    setParticipantCount(4);
    setCurrentTurn(1);
    setDraftMovie('');
    setExistingMoviesText('');
    setWatchedMovies('');
    setSetupError('');
    setCarriedCount(0);
    setMovies([]);
    setWatchOrder([]);
    setShowAdvanced(false);
    setCopied(false);
  };

  return (
    <main className="app-shell">
      <section className="card">
        <h1>Film Chooser</h1>
        <p className="subtitle">Pass the phone around. Everyone picks a movie. No peeking.</p>

        {stage === STAGE.setup && (
          <form className="stack" onSubmit={startSession}>
            <label htmlFor="participantCount">How many people are picking?</label>
            <div className="stepper">
              <button
                type="button"
                className="stepper-btn"
                onClick={() => setParticipantCount((n) => Math.max(1, n - 1))}
                aria-label="Decrease"
              >
                &minus;
              </button>
              <span className="stepper-value">{participantCount}</span>
              <button
                type="button"
                className="stepper-btn"
                onClick={() => setParticipantCount((n) => Math.min(20, n + 1))}
                aria-label="Increase"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="toggle-btn"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? 'Hide options' : 'Have a list from last time?'}
            </button>

            {showAdvanced && (
              <div className="stack advanced-section">
                <label htmlFor="existingMovies">Paste your previous list (one movie per line)</label>
                <textarea
                  id="existingMovies"
                  value={existingMoviesText}
                  onChange={(event) => setExistingMoviesText(event.target.value)}
                  placeholder={'Dune\nThe Matrix\nArrival\nHer\nInterstellar'}
                  rows={4}
                />

                <label htmlFor="watchedMovies">Already watched? (comma-separated)</label>
                <input
                  id="watchedMovies"
                  type="text"
                  value={watchedMovies}
                  onChange={(event) => setWatchedMovies(event.target.value)}
                  placeholder="e.g. Dune, The Matrix"
                />
              </div>
            )}

            {setupError && <p className="error-text">{setupError}</p>}
            <button type="submit" disabled={!canStart}>
              Start
            </button>
          </form>
        )}

        {stage === STAGE.handoff && (
          <div className="stack">
            <h2>{progressText}</h2>
            {carriedCount > 0 && (
              <p className="quiet">{carriedCount} movies carried from last time</p>
            )}
            <p>Hand the device to the next person.</p>
            <p className="quiet">Nobody can see what others picked.</p>
            <button type="button" onClick={() => setStage(STAGE.entry)}>
              I&apos;m ready
            </button>
          </div>
        )}

        {stage === STAGE.entry && (
          <form className="stack" onSubmit={submitMovie}>
            <h2>{progressText}</h2>
            <label htmlFor="movieTitle">Pick a movie</label>
            <input
              id="movieTitle"
              type="text"
              autoComplete="off"
              autoFocus
              value={draftMovie}
              onChange={(event) => setDraftMovie(event.target.value)}
              placeholder="e.g. Inception"
            />
            <button type="submit" disabled={!draftMovie.trim()}>
              Submit
            </button>
          </form>
        )}

        {stage === STAGE.reveal && (
          <div className="stack">
            <h2>Your Watch Order</h2>
            {carriedCount > 0 && (
              <p className="quiet">
                {watchOrder.length} movies total ({carriedCount} from last time, {watchOrder.length - carriedCount} new)
              </p>
            )}
            <ol>
              {watchOrder.map((movie, index) => (
                <li key={`${movie}-${index}`}>{movie}</li>
              ))}
            </ol>
            <div className="actions">
              <button type="button" onClick={startRevealReshuffle}>
                Reshuffle
              </button>
              <button type="button" onClick={copyList}>
                {copied ? 'Copied!' : 'Copy list'}
              </button>
              <button type="button" className="secondary-btn" onClick={resetAll}>
                New round
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
