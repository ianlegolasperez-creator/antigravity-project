# AGENTS.md — reglas del proyecto

## Entorno

Este proyecto se desarrolla con **Antigravity CLI (`agy`)** desde Hermes.

## Política de modelos

| Situación | Modelo | Esfuerzo |
|-----------|--------|----------|
| Orquestación / planificación | `gemini-pro-orchestrator-neon` | `medium` |
| Default (trabajo normal) | `gemini-4-hydrogen-medium` | `medium` |
| Tarea difícil / bloqueo | `gemini-4-carbon-medium` | `medium` |
| Default alternativo | `claude-sonnet-5-5-medium` | `medium` |

Ejemplo de invocación:

```bash
agy -p "<instrucción>" --model "gemini-4-hydrogen-medium" --effort medium --print-timeout 20m
```

## Convenciones

- `agy -p` devuelve **texto plano**. No hay `--output-format json` con envelope de resultado.
- No existe `--max-turns`; los one-shots se limitan con `--print-timeout` (default `5m`).
- Trabajo largo: correr en background con `notify_on_complete` y consultar el proceso.
- Multi-tarea: un `git worktree` por tarea, un `agy -p` independiente por worktree.

## Commits

- Un commit por cambio logical.
- Mensajes en español, imperativo y corto.
