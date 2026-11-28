export function httpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export function errorResponse(err) {
  let status = err.status || 500;
  if (err.name === 'ValidationError' || err.name === 'CastError') status = 400;
  if (status === 500) console.error(err);
  return Response.json({ error: err.message || 'Server error' }, { status });
}
