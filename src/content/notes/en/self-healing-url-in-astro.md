---
draft: false
selfHealing: lfhlng
legacySelfHealing:
  - "000010"
title: "Self-Healing URLs in Astro: Renaming Posts Without Breaking Links"
description: "In this post, I will talk about how to develop a functionality of self-healing URL in Astro project with a simple approach "
publishDate: 2024-07-19T15:39:00.000Z
category: Architecture
author: 000001-jorge-saud
collections:
  - astro
  - integration
tags:
  - architecture
  - functionalfeatures
cover: ../../../assets/images/selfhealing_url_lygv2g.webp
coverAlt: Self healing symbol
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about self-healing URLs in Astro. Renaming a blog post should not break all the links pointing to it. Self-healing URLs in Astro solve this by mapping a stable short code to the current slug, so old links redirect automatically forever. I built the first version of this feature and documented the approach. Sign in and tell me how you handle URL stability in your content sites.
  Read more: https://www.giorgiosaud.io/notebook/000010
  
  #Astro #WebDev #Architecture #SEO #URLs #LinksLiveLongAndProsper #SelfHealingNotSelfHelp
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: self-healing URLs in Astro: rename your posts without breaking a single link. Sign in and comment: https://www.giorgiosaud.io/notebook/000010 #Astro #SelfHealingNotSelfHelp
---

Dear notebook haha, nah, let's get to the point: today I want to write about self-healing URLs in Astro, so I can rename a post without breaking every link that already points to it.

First start to define what a self-healing URL is, a self-healing URL is like [medium. com](https://giorgiosaud.medium.com) posts a URL that has a unique identifier to allow redirect to a beauty URL path the structure of the URL normally is `https://giorgiosaud.medium.com/arquitectura-de-micro-frontend-trabaja-inteligentemente-no-m%C3%A1s-duro-8995417d821a` this structure is the ${baseUrl}/${post-name}-${id} this is the one which allows us to detect a malformed URL, if this is in the name will be replaced with the original one for example `https://giorgiosaud.medium.com/anything-8995417d821a` will redirect you to the self-healed original URL,

In other frameworks, it is easy to find information about it but in Astro, I can't find any doc related to it I made my implementation in which I use a self-healing ID in the content post, manually generated and I will add this ID to all my shareable links, and I made the implementation o a new [redirect] page inside /notebook path in pages folder:

```astro
---
import Container from "@components/container.astro";
import Layout from "@layouts/Layout.astro";
import { getCollection } from "astro:content";
export const prerender = false;
let path = Astro.url.pathname;
if (path.includes("/notebook/")) {
  const hashToHeal = path.match(/\/notebook\/.*?(\d{6})/)?.[1];
  if (hashToHeal) {
    const col = await getCollection("notes", (entry) => {
      return entry.data.selfHealing === hashToHeal;
    });

    if (col.length) {
      const redirect = "/notebook/" + col[0].slug;
      return Astro.redirect(redirect);
    }
  }
  return Astro.redirect("/404");
}
---
```

Before rendering my 404 page I will try to detect the self-healing ID and redirect to the collection available with this ID then in my normal URL I don't need to apply this but in the shareable link, I will include it because in other pages is common that the link is bad referenced.

For use this functionality we must me in hybrid mode.

> Thanks to [Tim Neubauer](https://timneubauer.dev/blog/copy-code-button-in-astro/) for the copy code button I use it only touching the css, and a little copilot refactor but it was great.
