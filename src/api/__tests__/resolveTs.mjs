// Lets the node test runner follow the extensionless relative imports of the source files (as the bundler does).
import { register } from 'node:module';

const hook = `
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (error && error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\\.[a-z]+$/i.test(specifier)) {
      return nextResolve(specifier + '.ts', context);
    }
    throw error;
  }
}`;

register(`data:text/javascript,${encodeURIComponent(hook)}`);
