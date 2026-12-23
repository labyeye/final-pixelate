import { render } from '../jest/openScreens';
import LoginScreen from '../src/screens/auth/LoginScreen';

test('login opens', async () => {
  expect(await render(LoginScreen, {}, 'empty')).toMatch(/log ?in/i);
});
