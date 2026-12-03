import { useState } from 'react'
import { importFiles } from '../storage/importBook'
import { deleteBook } from '../storage/library'
import { useBoard } from '../store'

/** Parent settings: import coloring books (PDF / pictures) and remove them again. */
export function BooksSection() {
  const books = useBoard((s) => s.books)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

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
      {books.length > 0 && (
        <ul className="book-list">
          {books.map((b) => (
            <li key={b.id}>
              <span>
                {b.title} <small>{b.pageCount} {b.pageCount === 1 ? 'sida' : 'sidor'}</small>
              </span>
              <button disabled={busy} onClick={() => void remove(b.id, b.title)}>
                Ta bort
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
