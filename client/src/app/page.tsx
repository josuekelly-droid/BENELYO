export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Grille de fond */}
      <div className="absolute inset-0 grid-bg opacity-40" />

      {/* Contenu */}
      <div className="relative container mx-auto max-w-screen-2xl px-6 py-24">
        <h1 className="text-7xl md:text-9xl font-bold tracking-tighter text-gradient animate-fade-up">
          BENELYO
        </h1>
        <p className="mt-6 text-xl text-muted animate-fade-up [animation-delay:150ms]">
          Transferts France → Bénin. <span className="text-accent">Sans friction.</span>
        </p>
        <button className="mt-10 px-6 py-3 bg-accent text-white rounded-md font-medium hover:bg-accent-hover transition-all hover:accent-glow animate-fade-up [animation-delay:300ms]">
          Créer un compte
        </button>
      </div>
    </main>
  );
}