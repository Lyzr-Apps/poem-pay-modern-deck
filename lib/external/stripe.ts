export async function createPaymentIntent() {
  try {
    const response = await fetch('/api/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'createPaymentIntent',
      }),
    })

    const result = await response.json()
    return result
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to create payment intent',
    }
  }
}
