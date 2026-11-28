package com.sistematecnologico.service;

import com.sistematecnologico.dto.usuario.RolUpdateRequest;
import com.sistematecnologico.entity.Rol;
import com.sistematecnologico.entity.Usuario;
import com.sistematecnologico.exception.ReglaNegocioException;
import com.sistematecnologico.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock private UsuarioRepository usuarioRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @InjectMocks private UsuarioService usuarioService;

    private Usuario administrador;

    @BeforeEach
    void setUp() {
        administrador = Usuario.builder().id(1L).nombre("Admin").apellido("Principal")
                .email("admin@techstore.com").rol(Rol.ADMIN).activo(true).build();
    }

    @Test
    @DisplayName("cambiarActivo(): impide desactivar el propio usuario")
    void noDesactivaPropioUsuario() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(administrador));

        assertThrows(ReglaNegocioException.class,
                () -> usuarioService.cambiarActivo(1L, false, "ADMIN@TECHSTORE.COM"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    @DisplayName("cambiarActivo(): impide desactivar al ultimo administrador")
    void noDesactivaUltimoAdministrador() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(administrador));
        when(usuarioRepository.countByRolAndActivoTrue(Rol.ADMIN)).thenReturn(1L);

        assertThrows(ReglaNegocioException.class,
                () -> usuarioService.cambiarActivo(1L, false, "otro@techstore.com"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    @DisplayName("cambiarRol(): impide quitar el rol al ultimo administrador")
    void noQuitaRolAlUltimoAdministrador() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(administrador));
        when(usuarioRepository.countByRolAndActivoTrue(Rol.ADMIN)).thenReturn(1L);

        assertThrows(ReglaNegocioException.class,
                () -> usuarioService.cambiarRol(1L, new RolUpdateRequest(Rol.CLIENTE), "otro@techstore.com"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    @DisplayName("eliminar(): impide eliminar al ultimo administrador")
    void noEliminaUltimoAdministrador() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(administrador));
        when(usuarioRepository.countByRol(Rol.ADMIN)).thenReturn(1L);

        assertThrows(ReglaNegocioException.class,
                () -> usuarioService.eliminar(1L, "otro@techstore.com"));
        verify(usuarioRepository, never()).delete(any());
    }
}
