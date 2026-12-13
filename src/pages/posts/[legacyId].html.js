// Old URLs were /posts/<number>.html; send them to /posts/<slug>/.
import { getPosts } from '../../lib/posts.mjs';
import { redirectPage } from '../../lib/redirect.mjs';

export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.filter((p) => p.legacyId).map((p) => ({ params: { legacyId: p.legacyId }, props: { to: p.url } }));
}

export function GET({ props }) {
  return redirectPage(props.to);
}
