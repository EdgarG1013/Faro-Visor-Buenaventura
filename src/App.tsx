import { RouterProvider } from 'react-router'
import { ProveedorSesion } from './contexts/ProveedorSesion'
import { router } from './routes'

export default function App() {
  return (
    <ProveedorSesion>
      <RouterProvider router={router} />
    </ProveedorSesion>
  )
}
