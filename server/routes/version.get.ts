// The deploy workflow waits until this reports the commit it just shipped.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'cache-control', 'no-store')
  return { version: process.env.APP_VERSION || 'dev' }
})
