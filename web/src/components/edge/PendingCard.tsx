import { Pattern } from '../Pattern';
import { LogoSpinner } from '../Logo';

// Proposal: what you just added shows up at the front of the right list straight away, before Q has read it,
// so a link or screenshot never seems to vanish. It has the same square as a card. While Q reads, the Q turns
// over a muted pattern. If Q can't make anything of it, the card says so and offers the two things you can do.
// A card Q has given up on opens, like any other card, to a sheet that says what happened and lets you take it away.
// Its own buttons are full 44px targets: "Remove" as a 20px line of text was easy to miss with a thumb.
export function PendingCard({ tab, source, state, note, image, onRetry, onRemove, onOpen }: {
  tab: string; source: string; state: 'reading' | 'failed' | 'nothing'; note?: string;
  image?: string | null; onRetry?: () => void; onRemove?: () => void; onOpen?: () => void;
}) {
  const failed = state !== 'reading';
  return (
    <article aria-busy={!failed} className="flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle">
      <div className="relative">
        {failed && onOpen && <button onClick={onOpen} aria-label={`Open ${source}`} className="absolute inset-0 z-[1]" />}
        {image
          ? <img src={image} alt="" className={`aspect-square w-full object-cover ${failed ? 'opacity-30 grayscale' : 'opacity-45'}`} />
          : <Pattern tab={tab} kind="pending" title={source} className={`aspect-square w-full ${failed ? 'opacity-30 grayscale' : 'opacity-45'}`} />}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-sm">
          {failed
            ? <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-2xl text-white" aria-hidden="true">?</span>
            : <LogoSpinner size={44} label="Reading" />}
        </span>
      </div>
      <div className="flex flex-col gap-xs p-md">
        <span className="self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]">
          {state === 'reading' ? 'Reading…' : state === 'nothing' ? 'Nothing found' : "Couldn't read"}
        </span>
        <h3 className="truncate text-lg leading-6 font-medium">{source}</h3>
        {note && <p className="text-sm text-[var(--fg-2)]">{note}</p>}
        {failed && (
          <div className="-mb-sm flex gap-lg text-sm font-medium">
            {(onRetry || !onRemove) && <button onClick={onRetry} className="-ml-sm min-h-11 px-sm text-[var(--label)]">{state === 'nothing' ? 'Tell Q' : 'Try again'}</button>}
            <button onClick={onRemove} className={`${onRetry || !onRemove ? '' : '-ml-sm '}min-h-11 px-sm text-[var(--fg-2)]`}>Remove</button>
          </div>
        )}
      </div>
    </article>
  );
}
