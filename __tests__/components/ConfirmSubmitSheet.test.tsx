import ConfirmSubmitSheet from '@/components/ConfirmSubmitSheet';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/components/AppBottomSheet', () => {
  const React = require('react');
  const { View } = require('react-native');

  const MockSheet = React.forwardRef(function MockSheetComponent(
    props: any,
    ref: any,
  ) {
    return <View>{props.children}</View>;
  });

  MockSheet.displayName = 'AppBottomSheetMock';

  return {
    __esModule: true,
    default: MockSheet,
    AppBottomSheet: MockSheet,
  };
});

describe('ConfirmSubmitSheet Component', () => {
  it('debe mostrar el estado de carga (Enviando...) correctamente', async () => {
    const mockOnConfirm = jest.fn();

    const { getByText } = await render(
      <ConfirmSubmitSheet isLoading={true} onConfirm={mockOnConfirm} />,
    );

    expect(getByText('Enviando...')).toBeTruthy();
  });

  it('debe mostrar el texto normal (Enviar) cuando no está cargando', async () => {
    const mockOnConfirm = jest.fn();

    const { getByText } = await render(
      <ConfirmSubmitSheet isLoading={false} onConfirm={mockOnConfirm} />,
    );

    expect(getByText('Enviar')).toBeTruthy();
  });

  it('debe llamar onConfirm al presionar Enviar', async () => {
    const mockOnConfirm = jest.fn();

    const { getByText } = await render(
      <ConfirmSubmitSheet isLoading={false} onConfirm={mockOnConfirm} />,
    );

    await fireEvent.press(getByText('Enviar'));

    expect(mockOnConfirm).toHaveBeenCalledTimes(1);
  });

  it('no debe llamar onConfirm al presionar Cancelar', async () => {
    const mockOnConfirm = jest.fn();

    const { getByText } = await render(
      <ConfirmSubmitSheet isLoading={false} onConfirm={mockOnConfirm} />,
    );

    await fireEvent.press(getByText('Cancelar'));

    expect(mockOnConfirm).not.toHaveBeenCalled();
  });

  it('debe mostrar el mensaje de sugerencia cuando isSuggestion es true', async () => {
    const mockOnConfirm = jest.fn();
    const { getByText } = await render(
      <ConfirmSubmitSheet
        isLoading={false}
        onConfirm={mockOnConfirm}
        isSuggestion={true}
      />,
    );

    expect(
      getByText(
        'Una vez enviada, no podrás editar esta sugerencia. ¿Seguro que quieres enviarla?',
      ),
    ).toBeTruthy();
  });

  it('debe mostrar el mensaje de reporte cuando isSuggestion es false o undefined', async () => {
    const mockOnConfirm = jest.fn();
    const { getByText } = await render(
      <ConfirmSubmitSheet
        isLoading={false}
        onConfirm={mockOnConfirm}
        isSuggestion={false}
      />,
    );

    expect(
      getByText(
        'Una vez enviado, no podrás editar este reporte. ¿Seguro que quieres enviarlo?',
      ),
    ).toBeTruthy();
  });
});
