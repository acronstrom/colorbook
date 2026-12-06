import { useState } from 'react'
import { importFiles } from '../storage/importBook'
import { deleteBook, renameBook } from '../storage/library'
import { useBoard } from '../store'

/** Free coloring pages to download for personal use, then import here. */
const FIND_MORE_URL = 'https://www.supercoloring.com/sv/section/coloring'

/** Parent settings: import coloring books (PDF / pictures) and remove them again. */
export function BooksSection() {
  const books = useBoard((s) => s.books)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  /** The book whose name is being edited, and the name typed so far. */
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null)

  const onFiles = async (list: FileList | null) => {
    const files = [...(list ?? [])]
    if (files.length === 0) return
    setBusy(true)
    setStatus('Läser filen…')
    try {
      const added = await importFiles(files, (done, total) =>
        setStatus(`Läser sida ${Math.min(done + 1, total)} av ${total}…`),
      )
      setStatus(
        added > 0
          ? `Klart! ${added} ${added === 1 ? 'sida' : 'sidor'} finns nu under 📚 Mina böcker.`
          : 'Hittade inga sidor att lägga till.',
      )
    } catch (err) {
      console.error(err)
      const locked = err instanceof Error && err.name === 'PasswordException'
      setStatus(
        locked
          ? 'Filen är lösenordsskyddad och kan inte läsas.'
          : 'Kunde inte läsa filen. Sidor som hann läsas in finns kvar.',
      )
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Ta bort "${title}" och allt som målats i den?`)) return
    await deleteBook(id)
    setStatus(null)
  }

  const saveName = async () => {
    if (!editing) return
    await renameBook(editing.id, editing.title)
    setEditing(null)
  }

  return (
    <section>
      <h3>Målarböcker</h3>
      <p className="hint">
        Lägg till en egen målarbok som PDF, eller bilder. Sidorna sparas bara på den här
        enheten och laddas aldrig upp.
      </p>
      <label className={`import-btn ${busy ? 'busy' : ''}`}>
        📚 {busy ? 'Importerar…' : 'Importera PDF eller bilder'}
        <input
          type="file"
          accept="application/pdf,.pdf,image/*"
          multiple
          disabled={busy}
          onChange={(e) => {
            void onFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
      {status && <p className="hint import-status">{status}</p>}
      <a className="find-more" href={FIND_MORE_URL} target="_blank" rel="noopener noreferrer">
        🔎 Hitta fler målarbilder
      </a>
      <p className="hint">
        Öppnar supercoloring.com i Safari. Ladda ner en bild eller PDF där, kom tillbaka och tryck
        på <strong>Importera</strong> ovan.
      </p>
      {books.length > 0 && (
        <ul className="book-list">
          {books.map((b) => (
            <li key={b.id}>
              {editing?.id === b.id ? (
                <form
                  className="book-rename"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void saveName()
                  }}
                >
                  <input
                    autoFocus
                    value={editing.title}
                    maxLength={40}
                    aria-label="Bokens namn"
                    onChange={(e) => setEditing({ id: b.id, title: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
                  />
                  <button type="submit" className="book-save" disabled={!editing.title.trim()}>
                    Spara
                  </button>
                  <button type="button" className="book-cancel" onClick={() => setEditing(null)}>
                    Avbryt
                  </button>
                </form>
              ) : (
                <>
                  <span>
                    {b.title} <small>{b.pageCount} {b.pageCount === 1 ? 'sida' : 'sidor'}</small>
                  </span>
                  <span className="book-actions">
                    <button
                      className="book-edit"
                      disabled={busy}
                      onClick={() => setEditing({ id: b.id, title: b.title })}
                    >
                      Byt namn
                    </button>
                    <button disabled={busy} onClick={() => void remove(b.id, b.title)}>
                      Ta bort
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
