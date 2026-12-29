---
draft: false
selfHealing: whycll
legacySelfHealing:
  - "000008"
starred: true
title: "Why I Call the Repository Pattern Data Layer Architecture"
description: The Repository pattern simplifies API connections, enhancing UI code by separating data handling in a structured Data Layer architecture.
publishDate: 2024-06-21T13:45:00.000Z
category: Architecture
author: 000001-jorge-saud
collections:
  - frontend
  - integration
tags:
  - microfrontend
  - development
  - frontend
  - backend
cover: ../../../assets/images/datalayer.webp
coverAlt: Dataset pattern invisible
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about the Repository pattern as Data Layer Architecture. It has a better name: Data Layer Architecture. Separating your API calls from your UI code is not just about testability, it is about giving your frontend a clean abstraction over whatever data source you have today. I revisit the pattern with modern frontend examples. Sign in and share how you structure your data layer.
  Read more: https://www.giorgiosaud.io/notebook/000008
  
  #FrontEnd #Architecture #WebDev #DataLayer #DesignPatterns #RepositoryPatternWalksIntoABar #DataLayerUp
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: the Repository pattern is actually called Data Layer Architecture and here is why the name matters. Sign in and comment: https://www.giorgiosaud.io/notebook/000008 #Architecture #DataLayerUp
---

Dear notebook haha, nah, let's get to the point: today I want to write about why I call the Repository pattern Data Layer architecture, and how it keeps network calls out of my UI code.

This post is created because @Kevcastle talk to me about the complex structure of the previous post related to Repository pattern and I try to resolve it in a simples way in more than one post, this is the first of Datalayer series.

Now that we are aligned with the world we can talk in a more light way about Datalayer Pattern.

This pattern allow us to encapsulate the concerns of API connections in a special way that, separates the User Experience from the network calls, allowing us to make simple code in our ui and only map and reformat the data from the network in a separated world.

How does it make to separate the worlds, lets start from inside out, from UI code to the api, in every place where we make an api call to a service, we must instead of call the axios, fetch or SDK client call a function thar resolves it to the data that our UI needs and sandbox the request in a file that make every conversion, connection, authorization, and all conectivity and mapping issue in one place called the DataLayer, this dataLayer can be pretty big in some cases, for this reason is that we use a composite pattern to separate the concerns and the repository pattern to encapsulate the request based on a Domain Driven Design level, or in simple words in a more business logic structures where we have a concern and all the connections that resolves that concern lives in the same Layer, given this observations we can make a call like this

```ts
// UX widget
interface MyUIData{
  email:string;
  name: string;
}
function myWidget(){
  const MyDataLayer=DataLayers.get('myData');
  const [isLoading,setIsLoading]=useState(true);
  const [data,setData]= useState<MyUIData>({
    name:'',
    email:''
  })

  useEffect(
    const fetchData=async()=>{
      try{
      const dataLayer=await MyDataLayer.getInformation()
      setData(dataLayer);
      }finally{
        setLoading(false)
      }
    }
    fetchData();
    ,[])
  if(isLoading){
    return <LoadingComponent>
  }
  return <MyLoadedComponent data={data}>
}
```

Look this example on it we can figure out that we are awaiting for information to render in our site and even use useQuery to allow caching of this data, but we are not concerned in how the data is fetched and niether how the data cames from the service because in the datalayer of myData we have all this logic and we can enforce to return in this method the same structire as MyUIData interface, this enforces the api request or datalayer to resolve as we need in the interface and when it fails it can even throw to show the error related to the integration.

This is the most simplistic way of implementation but inside of the layer we can use a diversity of clients to resolve every method of our dataLayer, evrytime returning the required UI element for our view layer.

And even we can separate the clients to make all the basic setup or interceptors in the Axios case to allow the call be as cleanest as possible.

this post is ahort but consice if you want some inner implementation of this pattern you can see the code in the [repository pattern post](/notebook/repository-pattern) where is a more specific implementation or examples of implementation
