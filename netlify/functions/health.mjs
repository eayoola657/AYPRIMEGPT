export default async function handler() {
  return new Response(
    JSON.stringify({
      status: "success",
      message: "AY PRIME GPT backend is running."
    }),
    {
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
}
