// as="input" (padrão) | "select" | "textarea"
export default function Campo({ id, rotulo, erro, as: Tag = 'input', children, ...props }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <Tag id={id} aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined} {...props}>
        {children}
      </Tag>
      {erro && <small id={`${id}-erro`} className="campo__erro">{erro}</small>}
    </div>
  );
}