import socket
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
try:
    s.connect(("8.8.8.8", 80))  # nao envia nada; so descobre qual placa de rede esta em uso
    print(" No celular, no mesmo Wi-Fi: http://%s:5500" % s.getsockname()[0])
except OSError:
    print(" Sem rede: o celular nao vai conseguir abrir agora.")
finally:
    s.close()
