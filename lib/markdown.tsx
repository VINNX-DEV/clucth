import React from "react";

/** Renderer markdown-lite estilo Discord: **bold** *it* ~~del~~ `code` ```bloco``` > citação ||spoiler|| @menção link */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // ordem importa: code primeiro
  const regex = /(`[^`\n]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(~~[^~]+~~)|(\|\|[^|]+\|\|)|(@[\w.-]+)|(https?:\/\/[^\s)]+)/g;
  let last = 0;
  let i = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const [full, code, bold, ital, del, spoil, mention, url] = match;
    const key = `${keyPrefix}-${i++}`;

    if (code) {
      nodes.push(
        <code key={key} className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[13px] text-neon-cyan">
          {code.slice(1, -1)}
        </code>
      );
    } else if (bold) {
      nodes.push(<strong key={key} className="font-bold text-white">{bold.slice(2, -2)}</strong>);
    } else if (ital) {
      nodes.push(<em key={key} className="italic">{ital.slice(1, -1)}</em>);
    } else if (del) {
      nodes.push(<s key={key} className="opacity-60">{del.slice(2, -2)}</s>);
    } else if (spoil) {
      nodes.push(
        <Spoiler key={key} text={spoil.slice(2, -2)} />
      );
    } else if (mention) {
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("cc:mention", { detail: mention.slice(1) }))}
          className="rounded bg-neon-cyan/15 px-1 font-semibold text-neon-cyan transition-colors hover:bg-neon-cyan/30"
        >
          {mention}
        </button>
      );
    } else if (url) {
      nodes.push(
        <a key={key} href={url} target="_blank" rel="noreferrer" className="text-neon-purple underline decoration-neon-purple/50 hover:text-neon-cyan">
          {url}
        </a>
      );
    }
    last = match.index + full.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function Spoiler({ text }: { text: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <span
      onClick={() => setOpen(true)}
      className={`cursor-pointer rounded px-1 ${open ? "" : "bg-black text-transparent select-none"}`}
      title={open ? undefined : " spoiler — clique para revelar"}
    >
      {open ? text : "█".repeat(Math.min(text.length, 12))}
    </span>
  );
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeBuf: string[] = [];
  let key = 0;

  const flushCode = () => {
    blocks.push(
      <pre key={key++} className="my-1 overflow-x-auto rounded-lg border border-edge bg-black/60 p-3 font-mono text-[13px] text-neon-lime">
        {codeBuf.join("\n")}
      </pre>
    );
    codeBuf = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote key={key++} className="my-1 border-l-2 border-neon-pink/60 pl-3 text-ink/80 italic">
          {renderInline(line.slice(2), `b${key}`)}
        </blockquote>
      );
      continue;
    }
    blocks.push(
      <p key={key++} className="whitespace-pre-wrap break-words">
        {renderInline(line, `l${key}`)}
      </p>
    );
  }
  if (inCode) flushCode();
  return <div className="space-y-0.5">{blocks}</div>;
}
