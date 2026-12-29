---
draft: false
title: "Preflight Requests and CORS: What Actually Happens"
selfHealing: prflgh
legacySelfHealing:
  - "000007"
description: Understand CORS and Preflight Requests to enhance your web app's security and optimize cross-domain resource sharing.
publishDate: 2024-05-30T21:46:00.000Z
category: Integration
author: 000001-jorge-saud
collections:
  - frontend
  - integration
tags:
  - frontend
  - csp
  - integrations
  - cors
  - preflightrequest
  - preflight
  - common-issues
cover: ../../../assets/images/preflight-request-12.webp
coverAlt: PReflight plane from pc
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about preflight requests and CORS. CORS errors in the browser console are one of the most common and most confusing integration problems. Preflight requests, OPTIONS methods, allowed headers — I break it all down clearly with real examples of what goes wrong and how to fix it on both the client and server side. Sign in and share your most memorable CORS war story.
  Read more: https://www.giorgiosaud.io/notebook/000007
  
  #CORS #WebDev #FrontEnd #Security #Integration #CORSisNotACurse #PreflightFrenzy
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: CORS and preflight requests demystified. What actually happens and how to fix it. Sign in and comment: https://www.giorgiosaud.io/notebook/000007 #CORS #CORSisNotACurse
---

Dear notebook haha, nah, let's get to the point: today I want to write about CORS and preflight requests, what the browser actually does before your cross-domain request goes out.

When we talk about client-side applications, advantages of microservices and micro-frontend, integrations from the client-side, and make our apps more independent we are talking about these common issues lets describe them briefly.

CORS(cross-origin resource sharing) for security communicational reasons browsers restrict cross-domain requests, but what is a cross-domain request? imagine a web served from an URL

`https://my.web.com`

That ask resources via XMLHttpRequest from another like this can be made via GET, POST, PUT, or PATCH methods.

`https://other.web.net/some-resource.json`

This is a cross-domain request because those are separated domains this could be owned by different developers/organizations and because of that, the browser need to ensure that we can access these resources securely.

Here is where CORS came in help every resource that must be fetched via the Fetch API or XMLHttpRequest must come with extra headers the main header that allows us to consume resources is Access-Control-Allow-Origin this header can be set to allow any origin to consume our resources like this:

`Access-Control-Allow-Origin: *`

or only restrict it to some site like this:

`Access-Control-Allow-Origin: https://my.web.com`

With that, we restrict access to our resources consumed directly from the browser but make it happen in all request is sometimes expensive, imagine that you have to upload via post some big image and after you send all this big request you get noticed that your URL is not allowed to consume this service, and there is where Preflight Requests came to help they are intimately related with cors because when we need access to an external resource like this from our website, the browser sends a request with the method OPTIONS to the server before the main one is sent to verify if this request can be done, normally it verifies if the request method is accepted and if the origin header is present in this resource, with this information and before sending any payload to the browser can check the health status and the capability of the service to execute the request.

This kind of request is called Preflight Request and is automatically called directly from the browser, not by the front end code but the browser itself makes the request to optimize the client resources (avoiding the expensive call of an API if it doesn't have security access or is down).

To finalize here is a graphic representing the way that said when the prefight request is called from Wikipedia
![Preflight schema](../../../assets/images/preflight-request-12.webp)

Here is a postman preflight test to validate if the response requires it and if the response of the OPTIONS request is ok

<script src="https://gist.github.com/Giorgiosaud/b01d2da46090f35ebbac533f1f0959b8.js"></script>
