# SourceLegend's license

Settles item 1 of *Unresolved* in the product's package design
(`/workspace/codestory/docs/superpowers/specs/2026-11-21-package-design.md`): the license's text and its owner. The draft there
is an *evaluation* license; this replaces it.

## Why

SourceLegend is **free for now, with a paid team tier later** *(user decision, 2026-11-26)*. Some parts may be opened later
*(user, 2026-11-26)*. The free version has to win individual developers inside companies, who use it on their employer's code
and are the teams that later buy. So the license has to let them do that without their legal department objecting, and must
agree with the home page's "It is free" *(presentation design, user decision 2026-11-22)*.

## Decisions

- **Who holds it.** The software's license is held by the owner **as a person**; the site is run by **a company**
  *(user decision, 2026-11-26)*: **Aitee Creative s.r.o.**, IČO 28872738, DIČ CZ28872738, Voskovcova 1075/51, Hlubočepy,
  152 00 Praha 5, registered at the Municipal Court in Prague, section C, file 150395 (from ARES, 2026-11-26); its own
  website is https://www.aitee.cz *(user, 2026-11-26)*, which is not SourceLegend's site (`<site>` below). The person may later
  move the rights to a company (in Czech law, an exclusive license with the right to sublicense and pass it on).
- **Approach A: a free-use license, by version** *(user decision, 2026-11-26)*. Anyone may use this version free, including
  commercially at work. Later versions may have other terms; that is where the team tier starts.
- **Ending it** *(user decision, 2026-11-26)*: at once, for one licensee who breaks it; for everyone, with at least 30 days'
  notice.
- **Kept from the draft:** no copying to others, no selling or hosting as a service, no reverse engineering (except where the
  law allows it regardless), the paragraph on what is sent, "as is".
- **Added** *(builder's call)*: a successor clause, so the rights can move to a company without a new license; the company is
  named as the one the update check talks to.

## Approaches considered

- **A. Free use, by version** (picked): free now, the paid tier through later versions and the 30-day notice.
- **B. Keep the evaluation license:** contradicts "It is free", and "evaluation only" is what makes a company forbid a tool on
  real code.
- **C. Source-available now** (e.g. the Functional Source License): goes against "closed now"; kept as one way to open parts
  later.

## The text

A draft for a lawyer to correct. `<site>` is a placeholder; the release script's placeholder check should cover it as it covers
`<the owner>` today.

> SourceLegend license. Copyright (c) 2026 Tomáš Čeleda. All rights reserved.
>
> You may install and use this version of SourceLegend free of charge, for any purpose, including your work on your employer's
> or your clients' code, on computers you or your employer control. You may not copy it to others, publish it, sell or rent
> it, or offer it as a service; others get their own copy from <site>. You may not decompile it, reverse engineer it or remove
> this notice, except where the law gives you that right regardless. Parts made by others keep their own licenses, listed in
> THIRD_PARTY_LICENSES.
>
> Aitee Creative s.r.o. runs <site> and distributes SourceLegend on the owner's behalf. The software looks for updates once a day and
> sends Aitee Creative s.r.o. its version, a random installation id, the system's type, the store it was installed from, if any, and,
> if you registered, your registration's tag, which is tied to the name and email you registered with; you can turn this off
> in Settings.
>
> Later versions may come with other terms, including paid ones. This license ends at once for anyone who breaks it. The owner
> may also end it for everyone by announcing it on <site> at least 30 days before; you then stop using the software and
> remove it. The owner may transfer the rights under this license to a successor, and this license then continues with them.
>
> The software is provided as is, without warranty of any kind, and the owner is not liable for any damage from its use, as
> far as the law allows.

## What changes where

- **The product** (`/workspace/codestory`, read-only from here): `LICENSE`, the package design's *The license* and
  *Unresolved* item 1, and decision D51's license line. Done in a session in that repository.
- **The four places** (page, install script, Settings, license) now name `Aitee Creative s.r.o.` as the receiver. The owner changes
  the product's three texts to match.
- **This site:** the site design's personal-data text names `Aitee Creative s.r.o.` as the controller of what the site stores;
  the footer's *License* link shows this text.
- **The owner's steps:** a one-page written permission from the person to the company to distribute SourceLegend and run
  registration and downloads; a lawyer's reading of the text, with three questions: the governing law, how far "as is"
  holds against consumers, and whether free software that collects registrations counts as "commercial" under the EU
  Product Liability Directive (in national law by 9 December 2026); confirming the copyright is the owner's alone (no
  employer claim); the site's address.

## Non-goals

- The team tier's terms and price: a later license for later versions.
- Which parts open, and under which license: decided when they open. Until then no outside code is accepted, so the owner
  stays free to relicense any part.

## Left to the builder

- The release script's placeholder check for `<site>`.
- Where the page shows the license (the footer link of the site design).
