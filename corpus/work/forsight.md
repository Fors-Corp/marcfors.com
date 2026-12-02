# forsight

## Problem

I wanted an observability stack I could version as two artifacts from one tree: the agent that collects and serves, and the React library it renders through.

## Approach

forsight ships a Go agent that collects metrics, serves an HTTP API and embeds its own dashboard, with ML anomaly scoring and forecasts, alongside the React component library used to draw it.

## Result

The agent, the embedded dashboard and the component library, with private source.

## Links

Stack: Go, TypeScript, React.
Private source.
Case study: /work/forsight
