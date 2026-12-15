---
title: "Running LiteLLM in production as a shared gateway for several model providers"
description: "How ReDevOps ran LiteLLM in production as a shared gateway in front of several model providers for a legal AI SaaS client: routing and fallbacks, keys and budgets, rate limits, observability, and failure modes."
draft: true
---

For about a year, ReDevOps owned the DevOps, infrastructure, platform and SRE work of a legal AI SaaS client. It was our only client over that period, and running the production LLM gateway was part of that ownership. The client's AI features depended on several model providers. More than one of its products needed to call them. If every product had its own integration with every provider, keys, error handling and logs would have been spread across the codebase, with no single place to see what model traffic was doing. We ran LiteLLM in production as a shared gateway in front of those providers, so the products had one place to route, control and monitor model traffic.

This post is about what it takes to operate a gateway like that: routing and fallbacks, keys and budgets, rate limits, observability, and the ways it can fail. Our written records cover the shape of the work, but not the configuration details. Where a detail is missing, I have left a marked gap instead of filling it with a plausible guess.

## Why one gateway

Legal AI products carry a heavy security and privacy load. They handle confidential legal documents and client data, and their buyers, often law firms and larger organizations, ask hard questions about where data lives and who can reach it. Model calls belong in that conversation. A prompt can hold a clause from a contract or a page of a case file, so the path from a product to a model provider is an access path for client data.

[Ertu to confirm: what model access looked like when ReDevOps started, for example separate provider integrations in each product, an existing gateway, or a handover from another team]

LiteLLM sits between the products and the providers as a proxy. Applications call it, usually through an API shaped like OpenAI's, and it translates each request to the provider that should answer. In this setup the provider credentials can stay on the gateway side, and each caller can hold a key issued by the gateway.

[Ertu to confirm: which model providers sat behind the gateway]
[Ertu to confirm: how many products used the gateway, and what kind of features called it]
[Ertu to confirm: how the gateway was deployed and scaled, for example Kubernetes or VMs, number of replicas, and whether Postgres and Redis were part of the setup]

## Routing and fallbacks

In LiteLLM, a caller asks for a model name, and that name is an alias. The `model_list` in the proxy config maps each alias to one or more deployments, and a deployment is a provider model plus its credentials and settings. When several deployments share one alias, the router load balances across them. The routing strategy is configurable: the default spreads requests with a simple shuffle, and other strategies prefer the least busy deployment, the one with the lowest latency, or the one with the most remaining usage.

The alias is what makes a shared gateway useful to product teams. A product keeps asking for the same name while the people who run the gateway change what sits behind it, add a second deployment, or move traffic to another provider. The product code does not change. That only works if the products agree to call aliases and not provider model names.

[Ertu to confirm: the model aliases the products called, and whether any alias had more than one deployment behind it]
[Ertu to confirm: the routing strategy in use, if it was changed from the default]

Retries and fallbacks solve different problems. A retry sends the same request again, and within a model group it can land on another deployment of the same alias. A fallback moves the request to a different model group after the retries are used up. LiteLLM has three fallback lists. Plain fallbacks cover most errors, including rate limits and provider outages. Context window fallbacks apply when the prompt is too long for the model. Content policy fallbacks apply when a provider rejects the request on content policy grounds. Each list is ordered, so the first backup is tried before the second.

A deployment that keeps failing is put in cooldown and left out of rotation for a short time. When the proxy runs as several replicas, LiteLLM uses Redis to share cooldown state and usage counters between them. Without shared state, each replica learns about a failing deployment on its own.

A fallback to another provider changes more than the route. The backup model can answer differently and cost differently. It can also enforce a different content policy. For a legal product, an answer that quietly came from a different model is worth knowing about, both for quality checks and for explaining results to the product team.

[Ertu to confirm: whether fallbacks between providers were configured, which model fell back to which, and what triggered them]
[Ertu to confirm: whether responses showed which model actually served the request, and whether product teams were told when a fallback answered]

Streaming is a separate case. Once a stream has started sending tokens, a failure partway through cannot always be retried cleanly, because the client has already received part of the answer.

[Ertu to confirm: whether the products used streaming, and how failures in the middle of a stream were handled]

## Keys and budgets

One reason to put a gateway in front of several providers is that the provider API keys stop spreading. They live in the gateway's configuration or secret store. Each caller gets a virtual key issued by the proxy. The master key is for administration: creating and revoking virtual keys, changing limits, and reading spend.

A virtual key can be restricted to a list of models, given an expiry date, and revoked on its own. Revoking one product's key does not mean rotating a provider key that other products depend on. Teams group keys, and budgets and limits can be set on the team as well as on the key.

Budgets cap spend in money. LiteLLM can set a maximum budget on the whole proxy, on a team, on a virtual key, on a user, and on a few other scopes, each with a reset period such as a day or a month. It works out spend from the token counts in each response and its price table for the model. When spend reaches the budget, requests under that budget are rejected. If several budgets apply to one request, the strictest one decides.

For a gateway shared by more than one product, this is how one caller is stopped from using up the budget the others need. For example, a batch job that loops over a large set of documents can spend a lot in a short time. A budget on its key turns that into a failure for that job alone.

[Ertu to confirm: whether virtual keys were issued per product, per team, per environment, or in some other split]
[Ertu to confirm: where provider keys were stored, and how they were rotated]
[Ertu to confirm: whether budgets or spend limits were set, on which scope, and at what amounts]
[Ertu to confirm: whether Postgres stored keys and spend data]

## Rate limits

A budget limits money over days or a month. A rate limit caps traffic per minute. LiteLLM can set requests per minute (RPM) and tokens per minute (TPM) on a deployment, a virtual key, a team or a user, and it can cap parallel requests. A caller that goes over its own limit is rejected at the gateway, before its traffic pushes the shared provider account into the provider's own limit. Once the provider starts returning rate limit errors, every caller on that provider key feels it.

The two layers are easy to mix up. The provider enforces its quota on the provider account. When several virtual keys send traffic to the same provider account, the gateway's limits decide how that quota is shared between them. The limits on the keys should add up to something the provider account can actually serve, with room for retries and fallbacks, which add requests of their own.

[Ertu to confirm: which rate limits were set, on deployments, keys or teams, and the provider quotas they were sized against]
[Ertu to confirm: what a product saw when it hit a limit, and whether product clients retried]

## Observability

The gateway gave the client's products a single place to monitor model traffic. LiteLLM tracks spend per key, team and model, and it can send logs, metrics and traces to outside systems through callbacks. Prometheus metrics and tracing backends are among the supported options.

The questions I want answered from a shared gateway are simple. Which key called which model? How long did the call take? Did it fail, retry or fall back? What did it cost? Spend per key also shows which product is driving the bill, which is hard to see when each product calls providers directly.

Logging needs care with legal documents. If request and response logging is turned on, prompts and completions can end up in a log store, and those prompts can contain client material. Where those logs go, who can read them, and how long they are kept are decisions to make on purpose.

[Ertu to confirm: which observability tools were used for the gateway, such as Prometheus, Grafana, a tracing backend or a log store]
[Ertu to confirm: whether prompt and completion logging was enabled, and where those logs were stored]
[Ertu to confirm: any gateway figures that can be shared, such as request volume, latency, error rate or uptime]

## Failure modes

A shared gateway is a shared dependency. If the gateway is down, every product that relies on it loses model access, even when every provider is healthy. That is the price of having one control point, and it is why the gateway itself has to be run like any other production service: more than one replica, health checks, and deploys that do not drop traffic.

[Ertu to confirm: how many gateway replicas ran, how health checks and deploys were handled, and whether the gateway had any downtime]

Behind the gateway, the failures look different:

- A provider outage, or a provider returning rate limit errors. Retries and fallbacks help only while some healthy deployment is left.
- An expired, revoked or wrong provider key. Every model that uses that key fails at the same time.
- A virtual key that is over its budget or its rate limit. Only that caller fails, which is what the limit is for.
- Loss of Postgres or Redis, if the proxy depends on them. Virtual key checks, spend tracking and shared cooldown state rely on those stores.
- A config change that renames an alias or points it at the wrong deployment. The process stays up and healthy while the products fail.

[Ertu to confirm: whether the proxy depended on Postgres or Redis, and how those were kept available]
[Ertu to confirm: any real incident involving the gateway, what broke, how it was noticed, and what changed afterward]

## Lessons learned

The main thing this engagement showed me is that model access is platform work. The client needed one team accountable for its whole platform layer, and the path to the model providers was part of that layer. With LiteLLM in production, more than one product reached several providers through one place that could route, control and monitor the traffic.

[Ertu to confirm: the lessons you actually took from running the gateway, for example a mistake, a setting you would choose differently, or something that worked better than expected]

The specifics that would make this post more useful to another engineer are still open: the routing rules, how keys were split, the limits, the monitoring setup, and any failures. I would rather leave those marked than publish details that are not on record.

If you are putting several model providers behind one entry point and want a second look at routing, keys, limits or failure handling, [book a free consultation](/#intermission).
