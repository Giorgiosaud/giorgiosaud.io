---
draft: false
selfHealing: smplfd
legacySelfHealing:
  - "000011"
starred: true
title: Simplified Explanation of the Singleton Design Pattern
description: Discover the Singleton Design Pattern with simplified explanations and practical examples for effective application configuration and state management.
publishDate: 2023-11-14T14:39:00.000Z
category: Development
author: 000001-jorge-saud
collections:
  - architecture
  - patterns
tags:
  - design-patterns
  - development
cover: ../../../assets/images/singleton_hbupze.webp
coverAlt: Simplified Explanation of the Singleton Design Pattern
date: 2025-08-31T04:20:03.000Z
slug: singleton-simplificado
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de Singleton explicado simple, y de los pocos casos donde de verdad se gana su lugar.

Su propósito principal es restringir la instanciación de una clase a una única instancia. Tengo que aclarar que el caso de uso es muy difícil de encontrar, pero si lo piensas más a fondo, encontré algunos usos interesantes.

El caso de uso más conocido es usar una clase para definir la configuración de una aplicación. Para usar este patrón en ese caso necesitamos definir una clase con las definiciones y una configuración que solo instancie la clase si esa instancia no existe, así:

```js
class AppConfig {
  constructor() {
    this.apiEndpoint = "https://api.example.com";
    // Otras opciones de configuración
  }
}

const AppConfiguration = (() => {
  let instance;

  function createInstance() {
    return new AppConfig();
  }

  return {
    getInstance: () => {
      if (!instance) {
        instance = createInstance();
      }
      return instance;
    },
  };
})();

const config = AppConfiguration.getInstance();
```

Este caso de uso se puede resolver de forma más simple con unas constantes centralizadas o definiéndolas en las variables de entorno del proceso de deploy. Por eso se le conoce típicamente como un antipatrón y no como un patrón real.

Hay 2 formas muy útiles de usarlo. Una es usar este patrón para gobernar el estado de una aplicación de forma simple, por ejemplo en una aplicación de JS vanilla. Aquí va un ejemplo de este caso de uso:

```js
class GlobalState {
  constructor() {
    this.data = {};
  }

  setData(key, value) {
    this.data[key] = value;
  }

  getData(key) {
    return this.data[key];
  }
}

const AppState = (() => {
  let instance;

  function createInstance() {
    return new GlobalState();
  }

  return {
    getInstance: () => {
      if (!instance) {
        instance = createInstance();
      }
      return instance;
    },
  };
})();

// Uso
const appState = AppState.getInstance();
// Guardar datos
appState.setData("user", { id: 1, name: "John Doe" });
// Leer datos
```

Con este caso de uso podemos resolver un manejo de estado simple y centralizado.

El otro caso de uso común es usarlo como un Bus o un sistema PubSub para comunicar 2 elementos de scopes distintos:

```js
class EventBus {
  constructor() {
    this.listeners = {};
  }

  subscribe(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  publish(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((callback) => callback(data));
    }
  }
}

const EventManager = (() => {
  let instance;

  function createInstance() {
    return new EventBus();
  }

  return {
    getInstance: () => {
      if (!instance) {
        instance = createInstance();
      }
      return instance;
    },
  };
})();

// Uso
const eventBus = EventManager.getInstance();
eventBus.subscribe("userLoggedIn", (user) => {});
```

> Estos son algunos ejemplos simples de cómo implementar el Singleton, uno de los patrones de diseño más difíciles de entender.
