import { redirectPage } from '../lib/redirect.mjs';

export function GET() {
  return redirectPage('/about/');
}
