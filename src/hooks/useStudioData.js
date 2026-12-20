
import React from "react"
import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

export function useCategories() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      if (!supabase) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true })

      if (!error && active) setData(data || [])
      if (active) setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [])

  return { data, loading }
}

export function useEvents(limit) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      if (!supabase) {
        setLoading(false)
        return
      }

      let query = supabase
        .from("events")
        .select("*, categories(name, slug)")
        .eq("published", true)
        .order("event_date", { ascending: false })

      if (limit) query = query.limit(limit)

      const { data, error } = await query

      if (!error && active) setData(data || [])
      if (active) setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [limit])

  return { data, loading }
}

/* ALL MEDIA FROM A CATEGORY */

export function useCategoryMedia(slug) {
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      if (!supabase || !slug) {
        setMedia([])
        setLoading(false)
        return
      }

      setLoading(true)

      const { data: events, error: eventsError } = await supabase
        .from("events")
        .select("id, event_date, categories!inner(name, slug)")
        .eq("published", true)
        .eq("categories.slug", slug)
        .order("event_date", { ascending: false })

      if (eventsError) {
        console.error("Category events error:", eventsError)
        if (active) {
          setMedia([])
          setLoading(false)
        }
        return
      }

      if (!events || events.length === 0) {
        if (active) {
          setMedia([])
          setLoading(false)
        }
        return
      }

      const eventIds = events.map((event) => event.id)

      const { data: allMedia, error: mediaError } = await supabase
        .from("media")
        .select("*")
        .in("event_id", eventIds)
        .order("display_order", { ascending: true })

      if (mediaError) {
        console.error("Category media error:", mediaError)
        if (active) {
          setMedia([])
          setLoading(false)
        }
        return
      }

      // Keep events in date order and media in display order.
      const orderedMedia = events.flatMap((event) =>
        (allMedia || []).filter(
          (item) => item.event_id === event.id
        )
      )

      if (active) {
        setMedia(orderedMedia)
        setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [slug])

  return { media, loading }
}

export function useEvent(slug) {
  const [event, setEvent] = useState(null)
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      if (!supabase || !slug) {
        setLoading(false)
        return
      }

      const { data: e } = await supabase
        .from("events")
        .select("*, categories(name, slug)")
        .eq("slug", slug)
        .eq("published", true)
        .single()

      if (!e) {
        if (active) setLoading(false)
        return
      }

      const { data: m } = await supabase
        .from("media")
        .select("*")
        .eq("event_id", e.id)
        .order("display_order", { ascending: true })

      if (active) {
        setEvent(e)
        setMedia(m || [])
        setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [slug])

  return { event, media, loading }
}
