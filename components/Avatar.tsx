// Demo participants are made up, so never look their names up on GitHub.
export default function Avatar({ person, size = 32 }: { person: { login: string; name: string; demo: boolean }; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 }
  if (!person.demo) {
    return <img className="avatar" style={style} src={`https://github.com/${person.login}.png?size=${size * 2}`} alt="" loading="lazy" />
  }
  const initials = person.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const tone = [...person.login].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5
  return <span className={`avatar tone-${tone}`} style={style} aria-hidden="true">{initials}</span>
}
