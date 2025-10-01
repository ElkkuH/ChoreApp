import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create a Supabase client with the Auth context of the logged in user
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get the request body
    const { chorespaceId, newRecurringChoreId } = await req.json()

    if (!chorespaceId) {
      throw new Error('chorespaceId is required')
    }

    // 1. Get all recurring chores for this chorespace
    const { data: recurringChores, error: recurringError } = await supabaseClient
      .from('recurring_chores')
      .select('*')
      .eq('chorespace_id', chorespaceId)

    if (recurringError) throw recurringError

    // 2. Get existing pending chores to avoid duplicates
    const { data: existingChores, error: existingError } = await supabaseClient
      .from('chores')
      .select('*')
      .eq('chorespace_id', chorespaceId)
      .eq('status', 'pending')

    if (existingError) throw existingError

    const today = new Date()
    const dayOfWeek = today.getDay() // 0 = Sunday, 1 = Monday, etc.
    const dayOfMonth = today.getDate()

    // 3. Process each recurring chore
    for (const recurringChore of recurringChores) {
      let shouldCreateChore = false

      // If this is a new recurring chore, always create its first instance
      if (newRecurringChoreId && recurringChore.id === newRecurringChoreId) {
        shouldCreateChore = true
      } else {
        // Check if we should create a new chore based on the pattern
        switch (recurringChore.recurrence_pattern) {
          case 'daily':
            shouldCreateChore = true
            break
          case 'weekly':
            // Check if it's the correct day of the week
            shouldCreateChore = recurringChore.day_of_week === dayOfWeek
            break
          case 'monthly':
            // Check if it's the correct day of the month
            shouldCreateChore = recurringChore.day_of_month === dayOfMonth
            break
        }
      }

      if (shouldCreateChore) {
        // Check if a pending chore already exists for this recurring chore
        const existingChore = existingChores?.find(
          chore => chore.recurring_chore_id === recurringChore.id
        )

        if (!existingChore) {
          // Calculate the next due date based on recurrence type
          const nextDueDate = new Date()
          nextDueDate.setDate(nextDueDate.getDate() + 1) // Default to tomorrow

          // Try to find the most recent completed instance to reset instead of inserting a duplicate
          const { data: lastCompleted, error: fetchCompletedError } = await supabaseClient
            .from('chores')
            .select('id')
            .eq('chorespace_id', chorespaceId)
            .eq('recurring_chore_id', recurringChore.id)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
            .limit(1)

          if (fetchCompletedError) {
            console.error('Error fetching last completed chore to reset:', fetchCompletedError)
            throw fetchCompletedError
          }

          if (lastCompleted && lastCompleted.length > 0) {
            const { error: updateError } = await supabaseClient
              .from('chores')
              .update({ status: 'pending', completed_at: null, due_date: nextDueDate.toISOString() })
              .eq('id', lastCompleted[0].id)

            if (updateError) {
              console.error('Error resetting completed recurring chore to pending:', updateError)
              throw updateError
            }
          } else {
            // No completed instance to reset; create new chore from the recurring template
            const { error: insertError } = await supabaseClient
              .from('chores')
              .insert({
                title: recurringChore.title,
                description: recurringChore.description,
                status: 'pending',
                assigned_to: recurringChore.assigned_to,
                chorespace_id: chorespaceId,
                effort: recurringChore.effort,
                category: recurringChore.category,
                due_date: nextDueDate.toISOString(),
                is_recurring: true,
                recurring_chore_id: recurringChore.id,
                recurrence_pattern: recurringChore.recurrence_pattern,
                day_of_week: recurringChore.day_of_week,
                day_of_month: recurringChore.day_of_month
              })

            if (insertError) {
              console.error('Error creating chore from template:', insertError)
              throw insertError
            }
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
}) 