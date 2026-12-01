"use client";

import AddButton from "@/app/_components/AddButton";
import CreateModal from "@/app/_components/CreateModal";
import FileCard from "@/app/_components/FileCard";
import FolderCard from "@/app/_components/FolderCard";
import Header from "@/app/_components/Header";
import NavBar from "@/app/_components/NavBar";
import TableCrumbs from "@/app/_components/TableCrumbs";
import Image from "next/image";

import { File_data, Folder_data } from "@/lib/interfaces";
import { isForbiddenError, request } from "@/lib/request-utils";
import { FORBIDDEN_MESSAGE, upload_presigned_url } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

type NewFilePayload = {
  id_parent_folder: string;
  name: string;
  can_download: boolean;
  can_view: boolean;
  description: string;
};

function get_breadcrumb(
  url: Array<{ path: string; id: string }>,
  setUrl: React.Dispatch<React.SetStateAction<{ path: string; id: string }[]>>,
) {
  const result = [];
  result.push(
    <li className="inline-flex items-center" key={0}>
      <button
        onClick={() => setUrl([{ path: "/", id: "0" }])}
        className="inline-flex items-center cursor-pointer font-medium text-gray-500 hover:text-blue-600 hover:bg-gray-500 rounded-full px-2 dark:text-gray-400 dark:hover:text-white"
      >
        <svg
          className="w-3 h-3 me-2.5"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="m19.707 9.293-2-2-7-7a1 1 0 0 0-1.414 0l-7 7-2 2a1 1 0 0 0 1.414 1.414L2 10.414V18a2 2 0 0 0 2 2h3a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1h3a2 2 0 0 0 2-2v-7.586l.293.293a1 1 0 0 0 1.414-1.414Z" />
        </svg>
        /
      </button>
    </li>,
  );
  for (let i = 1; i < url.length; i++) {
    if (i === url.length - 1) {
      result.push(
        <li className="inline-flex items-center" key={i}>
          <svg
            className="rtl:rotate-180 w-3 h-3 text-gray-400"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 6 10"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="m1 9 4-4-4-4"
            />
          </svg>
          <button className="inline-flex items-center font-medium text-gray-500 hover:text-blue-600 cursor-pointer hover:bg-gray-500 rounded-full px-2 dark:text-gray-400 dark:hover:text-white">
            <span className="ms-1 font-medium text-gray-500 md:ms-2 dark:text-gray-400">
              {url[i].path}
            </span>
          </button>
        </li>,
      );
    } else {
      result.push(
        <li className="inline-flex items-center" key={i}>
          <svg
            className="rtl:rotate-180 w-3 h-3 text-gray-400"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 6 10"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="m1 9 4-4-4-4"
            />
          </svg>
          <button
            onClick={() => setUrl(url.slice(0, i + 1))}
            className="inline-flex items-center cursor-pointer font-medium text-gray-500 hover:text-blue-600 hover:bg-gray-500 rounded-full px-2 dark:text-gray-400 dark:hover:text-white"
          >
            <span className="ms-1 font-medium text-gray-500 md:ms-2 dark:text-gray-400">
              {url[i].path}
            </span>
          </button>
        </li>,
      );
    }
  }
  return result;
}

export default function AdminBiblioteca() {
  const [url, setUrl] = useState([{ path: "/", id: "0" }]);
  const [folders, setFolders] = useState<Folder_data[]>([]);
  const [files, setFiles] = useState<File_data[]>([]);
  const [newFolderModal, setNewFolderModal] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [newFolderCanView, setNewFolderCanView] = useState<boolean>(true);
  const [newFolderCanDownload, setNewFolderCanDownload] =
    useState<boolean>(true);
  const [newFileModal, setNewFileModal] = useState<boolean>(false);
  const [newFileName, setNewFileName] = useState<string>("");
  const [newFileCanView, setNewFileCanView] = useState<boolean>(true);
  const [newFileCanDownload, setNewFileCanDownload] = useState<boolean>(true);
  const [newFileDescription, setNewFileDescription] = useState<string>("");
  const [newFileD, setNewFileD] = useState<File | null>(null);
  const newFileDRef = useRef(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteFileModal, setDeleteFileModal] = useState<boolean>(false);
  const [deleteFolderModal, setDeleteFolderModal] = useState<boolean>(false);
  const [ready, setReady] = useState(false);
  const lastUrlRef = useRef(url);

  useEffect(() => {
    if (lastUrlRef.current !== url) {
      update_folders();
    }
    lastUrlRef.current = url;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const resetFileDRef = () => {
    if (newFileDRef.current) {
      (newFileDRef.current as HTMLInputElement).value = "";
      setNewFileD(null);
    }
  };

  function update_folders() {
    setReady(false);
    request(
      "GET",
      "/folder?folder=" + url[url.length - 1].id,
      "application/json",
    )
      .then((folder_data) => {
        const folders: Folder_data[] = [];
        const files: File_data[] = [];
        folder_data.forEach((data: Folder_data | File_data) => {
          if (data.type === "FOLDER") {
            folders.push(data as Folder_data);
          } else if (data.type === "FILE") {
            files.push(data as File_data);
          }
        });
        setReady(true);
        setFolders(folders);
        setFiles(files);
      })
      .catch((err) => console.log(err));
  }

  function closeCreateFolderModal() {
    setNewFolderModal(false);
    setNewFolderName("");
    setNewFolderCanView(true);
    setNewFolderCanDownload(true);
    resetFileDRef();
  }

  function closeCreateFileModal() {
    setNewFileModal(false);
    setNewFileName("");
    setNewFileCanView(true);
    setNewFileCanDownload(true);
    setNewFileDescription("");
    resetFileDRef();
  }

  async function newFolder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parent_id = url[url.length - 1].id;
    await request(
      "POST",
      "/folder",
      "application/json",
      JSON.stringify({
        id_parent_folder: "FOLDER#" + parent_id,
        name: newFolderName,
        can_download: newFolderCanDownload,
        can_view: newFolderCanView,
      }),
    )
      .then(() => {
        update_folders();
        setNewFolderModal(false);
        setNewFolderName("");
      })
      .catch((err) => {
        if (!isForbiddenError(err)) throw err;
        toast.error(FORBIDDEN_MESSAGE);
      });
  }

  async function uploadNewFile(file: File, payload: NewFilePayload) {
    const toastId = toast.loading("Subiendo archivo...");
    try {
      const folder_data = await request(
        "POST",
        "/file",
        "application/json",
        JSON.stringify(payload),
      );
      await upload_presigned_url(file, folder_data.file_data.url);
      toast.success("Archivo subido correctamente", { id: toastId });
      update_folders();
    } catch (err) {
      console.log("Upload failed:", { path: "/file" });
      toast.error(
        isForbiddenError(err)
          ? FORBIDDEN_MESSAGE
          : "No se pudo subir el archivo. Inténtalo de nuevo.",
        { id: toastId },
      );
    }
  }

  async function newFile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newFileD == null) {
      toast.error("No se ha seleccionado un archivo");
      // CreateModal cierra el modal solo cuando esta promesa resuelve (ver
      // CreateModal.tsx `handleSubmit`); al rechazarla, el modal permanece
      // abierto y el botón "OK" vuelve a estar disponible para reintentar
      // sin tener que cerrar y reabrir el modal.
      throw new Error("No se ha seleccionado un archivo");
    }

    const payload: NewFilePayload = {
      id_parent_folder: "FOLDER#" + url[url.length - 1].id,
      name: newFileName,
      can_download: newFileCanDownload,
      can_view: newFileCanView,
      description: newFileDescription,
    };
    void uploadNewFile(newFileD, payload);
  }

  async function view_file(file_data: File_data) {
    window.open("/file/" + file_data.id.split("#")[1], "_blank");
    //const data = await request('GET', '/file?id_file=' + file_data.id.split('#')[1], 'application/json', Cookies.get('idToken'), null);
    //const file_url = data.url;
    //window.open(file_url, '_blank');
  }

  function delete_folder(id: string) {
    setDeleteId(id);
    setDeleteFolderModal(true);
  }

  async function deleteFolder(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    if (deleteId == null) {
      alert("No se ha seleccionado ningun folder");
      return;
    }
    request(
      "DELETE",
      "/folder?id_folder=" + deleteId.split("#")[1],
      "application/json",
    )
      .then(() => {
        alert("Folder eliminado correctamente");
        update_folders();
        setDeleteFolderModal(false);
      })
      .catch((err) =>
        toast.error(
          isForbiddenError(err)
            ? FORBIDDEN_MESSAGE
            : "No se pudo eliminar el folder. Inténtalo de nuevo.",
        ),
      );
  }

  function delete_file(id: string) {
    setDeleteId(id);
    setDeleteFileModal(true);
  }

  async function deleteFile(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    if (deleteId == null) {
      alert("No se ha seleccionado ningun documento");
      return;
    }
    request(
      "DELETE",
      "/file?id_file=" + deleteId.split("#")[1],
      "application/json",
    )
      .then(() => {
        alert("Documento eliminado correctamente");
        update_folders();
        setDeleteFileModal(false);
      })
      .catch((err) =>
        toast.error(
          isForbiddenError(err)
            ? FORBIDDEN_MESSAGE
            : "No se pudo eliminar el documento. Inténtalo de nuevo.",
        ),
      );
  }

  function onFileDrag(event: React.DragEvent<HTMLInputElement>) {
    event.preventDefault();
  }
  function onFileDrop(
    event:
      | React.DragEvent<HTMLDivElement>
      | React.ChangeEvent<HTMLInputElement>,
  ) {
    event.preventDefault();
    const files =
      "dataTransfer" in event ? event.dataTransfer.files : event.target.files;
    if (files === null) {
      alert("No se ha seleccionado ningun archivo");
      return;
    }
    if (files[0].size > 25 * 1000 * 1000) {
      alert("El archivo es demasiado grande");
      return;
    }
    if (
      files[0].type != "application/pdf" &&
      files[0].type != "image/jpeg" &&
      files[0].type != "image/png" &&
      files[0].type != "video/mp4"
    ) {
      console.log(files[0].type);
      alert("El archivo debe ser un pdf, jpg, jpeg, png o mp4");
      return;
    }
    setNewFileName(files[0].name);
    setNewFileD(files[0]);
  }

  return (
    <main>
      <NavBar callback={update_folders} />
      <div className="md:ml-56 mt-16 md:mt-14">
        <div className="min-h-screen size-full dark:bg-gray-900 bg-gray-50 flex  justify-center">
          <section className="size-full bg-gray-50 dark:bg-gray-900 p-3 sm:p-5 antialiased ">
            <div className="px-2">
              <div className="flex flex-row justify-between gap-4 mb-4">
                <Header title="Administrador de Biblioteca Scout" />

                {/* Buscador 
                            <SearchBar
                                handleSubmit={handleSubmit}
                                searchTerm={searchTerm}
                                setSearchTerm={setSearchTerm}
                                placeholder="Buscar anuncios..."
                            />
                            */}
                {/* Botón añadir */}
                <div className="flex flex-row gap-2">
                  <AddButton
                    text="Añadir Folder"
                    onClick={() => setNewFolderModal(true)}
                  />
                  <AddButton
                    text="Añadir Archivo"
                    onClick={() => setNewFileModal(true)}
                  />
                </div>
              </div>

              <TableCrumbs
                ready={ready}
                getCrumbs={() => get_breadcrumb(url, setUrl)}
                headerRows={
                  <tr>
                    <th scope="col" className="w-1/6 px-2 py-2" align="center">
                      Tipo
                    </th>
                    <th scope="col" className="w-2/3 px-2 py-2">
                      Nombre
                    </th>
                    {/**
                                                <th scope="col" className="px-2 py-2">
                                                    <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>

                                                </th>
                                                <th scope="col" className="px-2 py-2">
                                                    <svg className="h-8 w-8 text-gray-400" width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">  <path stroke="none" d="M0 0h24v24H0z" />
                                                        <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
                                                        <polyline points="7 11 12 16 17 11" />
                                                        <line x1="12" y1="4" x2="12" y2="16" />
                                                    </svg>
                                                </th>
                                                 */}
                    <th scope="col" className="w-2/3 px-2 py-2">
                      Fecha
                    </th>
                    <th scope="col" className="w-2/3 px-2 py-2">
                      Acciones
                    </th>
                  </tr>
                }
                dataRowsFolders={folders.map((folder) => (
                  <tr
                    key={folder.id}
                    className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-700"
                  >
                    <td
                      className="px-2 py-2 cursor-pointer"
                      align="center"
                      onClick={() =>
                        setUrl(
                          url.concat({
                            path: folder.name,
                            id: folder.id.split("#")[1],
                          }),
                        )
                      }
                    >
                      <svg
                        className="h-5 w-5 text-gray-400 "
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                        stroke="currentColor"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path stroke="none" d="M0 0h24v24H0z" />
                        <path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2" />
                      </svg>
                    </td>
                    <td
                      scope="row"
                      className="w-2/3 px-2 py-2 font-medium text-gray-900 whitespace-nowrap dark:text-white cursor-pointer"
                      onClick={() =>
                        setUrl(
                          url.concat({
                            path: folder.name,
                            id: folder.id.split("#")[1],
                          }),
                        )
                      }
                    >
                      {folder.name}
                    </td>
                    <td
                      scope="row"
                      className="w-2/3 px-2 py-2 font-medium text-gray-900 whitespace-nowrap dark:text-white"
                    ></td>
                    <td className="px-4 py-3 text-right">
                      <div className="relative inline-block text-left">
                        {/*
                                                <button
                                                    onClick={() => console.log(folder.id)}
                                                    className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-400 bg-gray-100 dark:hover:bg-gray-700 cursor-pointer rounded-lg"
                                                    disabled
                                                >
                                                    <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                                                        <path fillRule="evenodd" clipRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                                    </svg>
                                                    Editar
                                                </button>
                                                */}
                        <button
                          onClick={() => delete_folder(folder.id)}
                          className="flex w-full items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:hover:bg-gray-700 cursor-pointer rounded-lg"
                        >
                          <svg
                            className="w-4 h-4 lg:mr-2"
                            viewBox="0 0 14 15"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              fill="currentColor"
                              d="M6.09922 0.300781C5.93212 0.30087 5.76835 0.347476 5.62625 0.435378C5.48414 0.523281 5.36931 0.649009 5.29462 0.798481L4.64302 2.10078H1.59922C1.36052 2.10078 1.13161 2.1956 0.962823 2.36439C0.79404 2.53317 0.699219 2.76209 0.699219 3.00078C0.699219 3.23948 0.79404 3.46839 0.962823 3.63718C1.13161 3.80596 1.36052 3.90078 1.59922 3.90078V12.9008C1.59922 13.3782 1.78886 13.836 2.12643 14.1736C2.46399 14.5111 2.92183 14.7008 3.39922 14.7008H10.5992C11.0766 14.7008 11.5344 14.5111 11.872 14.1736C12.2096 13.836 12.3992 13.3782 12.3992 12.9008V3.90078C12.6379 3.90078 12.8668 3.80596 13.0356 3.63718C13.2044 3.46839 13.2992 3.23948 13.2992 3.00078C13.2992 2.76209 13.2044 2.53317 13.0356 2.36439C12.8668 2.1956 12.6379 2.10078 12.3992 2.10078H9.35542L8.70382 0.798481C8.62913 0.649009 8.5143 0.523281 8.37219 0.435378C8.23009 0.347476 8.06631 0.30087 7.89922 0.300781H6.09922ZM4.29922 5.70078C4.29922 5.46209 4.39404 5.23317 4.56282 5.06439C4.73161 4.8956 4.96052 4.80078 5.19922 4.80078C5.43791 4.80078 5.66683 4.8956 5.83561 5.06439C6.0044 5.23317 6.09922 5.46209 6.09922 5.70078V11.1008C6.09922 11.3395 6.0044 11.5684 5.83561 11.7372C5.66683 11.906 5.43791 12.0008 5.19922 12.0008C4.96052 12.0008 4.73161 11.906 4.56282 11.7372C4.39404 11.5684 4.29922 11.3395 4.29922 11.1008V5.70078ZM8.79922 4.80078C8.56052 4.80078 8.33161 4.8956 8.16282 5.06439C7.99404 5.23317 7.89922 5.46209 7.89922 5.70078V11.1008C7.89922 11.3395 7.99404 11.5684 8.16282 11.7372C8.33161 11.906 8.56052 12.0008 8.79922 12.0008C9.03791 12.0008 9.26683 11.906 9.43561 11.7372C9.6044 11.5684 9.69922 11.3395 9.69922 11.1008V5.70078C9.69922 5.46209 9.6044 5.23317 9.43561 5.06439C9.26683 4.8956 9.03791 4.80078 8.79922 4.80078Z"
                            />
                          </svg>
                          <div className="hidden lg:inline">Eliminar</div>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                dataRowsFiles={files.map((file) => (
                  <tr
                    key={file.id}
                    className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-700"
                  >
                    <td
                      className="px-2 py-2 cursor-pointer"
                      align="center"
                      onClick={async () => await view_file(file)}
                    >
                      <div className="relative w-[60px] h-24">
                        {file.thumbnail && (
                          <Image
                            src={file.thumbnail}
                            alt={file.name}
                            fill
                            className="object-contain"
                            // La miniatura puede no existir aún (recién subida) o ya no existir (recién borrada).
                            onError={(e) => (e.currentTarget.style.display = "none")}
                          />
                        )}
                      </div>
                    </td>
                    <td
                      scope="row"
                      className="w-4/5 px-2 py-2 font-medium text-gray-900 whitespace-nowrap dark:text-white cursor-pointer"
                      onClick={async () => await view_file(file)}
                    >
                      {file.name}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {new Date(file.created * 1000).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="relative inline-block text-left">
                        {/*
                                                <button
                                                    onClick={() => console.log(file.id)}
                                                    className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-400 bg-gray-100 dark:hover:bg-gray-700 cursor-pointer rounded-lg"
                                                    disabled
                                                >
                                                    <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                                                        <path fillRule="evenodd" clipRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                                    </svg>
                                                    Editar
                                                </button>
                                                */}
                        <button
                          onClick={() => delete_file(file.id)}
                          className="flex w-full items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:hover:bg-gray-700 cursor-pointer rounded-lg"
                        >
                          <svg
                            className="w-4 h-4 lg:mr-2"
                            viewBox="0 0 14 15"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              fill="currentColor"
                              d="M6.09922 0.300781C5.93212 0.30087 5.76835 0.347476 5.62625 0.435378C5.48414 0.523281 5.36931 0.649009 5.29462 0.798481L4.64302 2.10078H1.59922C1.36052 2.10078 1.13161 2.1956 0.962823 2.36439C0.79404 2.53317 0.699219 2.76209 0.699219 3.00078C0.699219 3.23948 0.79404 3.46839 0.962823 3.63718C1.13161 3.80596 1.36052 3.90078 1.59922 3.90078V12.9008C1.59922 13.3782 1.78886 13.836 2.12643 14.1736C2.46399 14.5111 2.92183 14.7008 3.39922 14.7008H10.5992C11.0766 14.7008 11.5344 14.5111 11.872 14.1736C12.2096 13.836 12.3992 13.3782 12.3992 12.9008V3.90078C12.6379 3.90078 12.8668 3.80596 13.0356 3.63718C13.2044 3.46839 13.2992 3.23948 13.2992 3.00078C13.2992 2.76209 13.2044 2.53317 13.0356 2.36439C12.8668 2.1956 12.6379 2.10078 12.3992 2.10078H9.35542L8.70382 0.798481C8.62913 0.649009 8.5143 0.523281 8.37219 0.435378C8.23009 0.347476 8.06631 0.30087 7.89922 0.300781H6.09922ZM4.29922 5.70078C4.29922 5.46209 4.39404 5.23317 4.56282 5.06439C4.73161 4.8956 4.96052 4.80078 5.19922 4.80078C5.43791 4.80078 5.66683 4.8956 5.83561 5.06439C6.0044 5.23317 6.09922 5.46209 6.09922 5.70078V11.1008C6.09922 11.3395 6.0044 11.5684 5.83561 11.7372C5.66683 11.906 5.43791 12.0008 5.19922 12.0008C4.96052 12.0008 4.73161 11.906 4.56282 11.7372C4.39404 11.5684 4.29922 11.3395 4.29922 11.1008V5.70078ZM8.79922 4.80078C8.56052 4.80078 8.33161 4.8956 8.16282 5.06439C7.99404 5.23317 7.89922 5.46209 7.89922 5.70078V11.1008C7.89922 11.3395 7.99404 11.5684 8.16282 11.7372C8.33161 11.906 8.56052 12.0008 8.79922 12.0008C9.03791 12.0008 9.26683 11.906 9.43561 11.7372C9.6044 11.5684 9.69922 11.3395 9.69922 11.1008V5.70078C9.69922 5.46209 9.6044 5.23317 9.43561 5.06439C9.26683 4.8956 9.03791 4.80078 8.79922 4.80078Z"
                            />
                          </svg>
                          <div className="hidden lg:inline">Eliminar</div>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                cardFolders={folders.map((folder) => (
                  <FolderCard
                    key={folder.id}
                    title={folder.name}
                    onClick={() =>
                      setUrl(
                        url.concat({
                          path: folder.name,
                          id: folder.id.split("#")[1],
                        }),
                      )
                    }
                    onDelete={() => delete_folder(folder.id)}
                    is_admin={true}
                  />
                ))}
                cardFiles={files.map((file) => (
                  <FileCard
                    key={file.id}
                    title={file.name}
                    image={file.thumbnail}
                    onClick={async () => await view_file(file)}
                    onDelete={() => delete_file(file.id)}
                    is_admin={true}
                  />
                ))}
              />
            </div>
          </section>
        </div>

        <CreateModal
          title="Crear nuevo Folder"
          toggleModal={newFolderModal}
          onClose={closeCreateFolderModal}
          onSubmit={newFolder}
        >
          <div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Nombre del folder
              </label>
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                type="text"
                name="name"
                id="name"
                className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-600 focus:border-primary-600 block w-full p-2.5 dark:bg-gray-600 dark:border-gray-500 dark:placeholder-gray-400 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
                placeholder="Folder sin nombre"
                required={true}
              ></input>
            </div>
            <div className="mb-6">
              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  onChange={() => {
                    setNewFolderCanView(!newFolderCanView);
                  }}
                  className="sr-only peer"
                  checked={newFolderCanView}
                ></input>
                <div className="relative w-11 h-6 bg-gray-400 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                <span className="ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">
                  Visible
                </span>
              </label>
            </div>
            <div className="mb-6">
              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  onChange={() => {
                    setNewFolderCanDownload(!newFolderCanDownload);
                  }}
                  className="sr-only peer"
                  checked={newFolderCanDownload}
                ></input>
                <div className="relative w-11 h-6 bg-gray-400 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                <span className="ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">
                  Descargable
                </span>
              </label>
            </div>
          </div>
        </CreateModal>

        <CreateModal
          title="Subir nuevo Archivo"
          toggleModal={newFileModal}
          onClose={closeCreateFileModal}
          onSubmit={newFile}
        >
          <div>
            <div
              className="flex items-center justify-center w-full"
              onDragOver={onFileDrag}
              onDrop={onFileDrop}
            >
              <label
                htmlFor="dropzone-file"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:hover:border-gray-500 dark:hover:bg-gray-600"
              >
                {newFileD === null ? (
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg
                      className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 20 16"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                      />
                    </svg>
                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="font-semibold">Click para subir</span> o
                      arrastra el archivo
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      .pdf .jpg .jpeg .png .mp4 (MAX. 25MB).
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg
                      className="w-6 h-6 text-gray-800 dark:text-white"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="m8.032 12 1.984 1.984 4.96-4.96m4.55 5.272.893-.893a1.984 1.984 0 0 0 0-2.806l-.893-.893a1.984 1.984 0 0 1-.581-1.403V7.04a1.984 1.984 0 0 0-1.984-1.984h-1.262a1.983 1.983 0 0 1-1.403-.581l-.893-.893a1.984 1.984 0 0 0-2.806 0l-.893.893a1.984 1.984 0 0 1-1.403.581H7.04A1.984 1.984 0 0 0 5.055 7.04v1.262c0 .527-.209 1.031-.581 1.403l-.893.893a1.984 1.984 0 0 0 0 2.806l.893.893c.372.372.581.876.581 1.403v1.262a1.984 1.984 0 0 0 1.984 1.984h1.262c.527 0 1.031.209 1.403.581l.893.893a1.984 1.984 0 0 0 2.806 0l.893-.893a1.985 1.985 0 0 1 1.403-.581h1.262a1.984 1.984 0 0 0 1.984-1.984V15.7c0-.527.209-1.031.581-1.403Z"
                      />
                    </svg>
                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="font-semibold">{newFileD.name}</span>
                    </p>
                  </div>
                )}

                <input
                  id="dropzone-file"
                  type="file"
                  className="hidden"
                  ref={newFileDRef}
                  onChange={onFileDrop}
                />
              </label>
            </div>
            <div className="my-4">
              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  onChange={() => {
                    setNewFileCanView(!newFileCanView);
                  }}
                  className="sr-only peer"
                  checked={newFileCanView}
                ></input>
                <div className="relative w-11 h-6 bg-gray-400 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                <span className="ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">
                  Visible
                </span>
              </label>
            </div>
            <div className="my-4">
              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  onChange={() => {
                    setNewFileCanDownload(!newFileCanDownload);
                  }}
                  className="sr-only peer"
                  checked={newFileCanDownload}
                ></input>
                <div className="relative w-11 h-6 bg-gray-400 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                <span className="ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">
                  Descargable
                </span>
              </label>
            </div>
            <div className="ma-4">
              <label
                htmlFor="message"
                className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
              >
                Descripción
              </label>
              <textarea
                onChange={(e) => {
                  setNewFileDescription(e.target.value);
                }}
                value={newFileDescription}
                id="message"
                rows={4}
                className="block p-2.5 w-full text-sm text-gray-900 bg-gray-50 rounded-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                placeholder="Descripción del archivo..."
              ></textarea>
            </div>
          </div>
        </CreateModal>

        <div
          id="deleteFolderModal"
          tabIndex={-1}
          aria-hidden="true"
          className={
            "fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 " +
            (deleteFolderModal ? "" : "hidden")
          }
        >
          <div className="relative w-full max-w-2xl mx-auto p-4">
            <div className="relative rounded-2xl bg-white shadow-xl dark:bg-gray-900 px-6 py-8">
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white">
                  Eliminar Folder
                </h3>
                <button
                  type="button"
                  onClick={() => setDeleteFolderModal(false)}
                  className="rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                  aria-label="Cerrar"
                >
                  <svg
                    className="w-6 h-6 text-gray-600 dark:text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <svg
                className="text-gray-400 dark:text-gray-500 w-11 h-11 mb-3.5 mx-auto"
                aria-hidden="true"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="mb-4 text-gray-500 dark:text-gray-300">
                ¿Seguro que desea eliminar este Folder?
              </p>
              <div className="flex justify-center items-center space-x-4">
                <button
                  onClick={() => setDeleteFolderModal(false)}
                  data-modal-toggle="deleteModal"
                  type="button"
                  className="py-2 px-3 text-sm font-medium text-gray-500 bg-white rounded-lg border border-gray-200 hover:bg-gray-100 focus:ring-4 focus:outline-none focus:ring-primary-300 hover:text-gray-900 focus:z-10 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:text-white dark:hover:bg-gray-600 dark:focus:ring-gray-600"
                >
                  No, cancelar
                </button>
                <button
                  onClick={(e) => deleteFolder(e)}
                  type="submit"
                  className="py-2 px-3 text-sm font-medium text-center text-white bg-red-600 rounded-lg hover:bg-red-700 focus:ring-4 focus:outline-none focus:ring-red-300 dark:bg-red-500 dark:hover:bg-red-600 dark:focus:ring-red-900"
                >
                  Yes, seguro
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          id="deleteFileModal"
          tabIndex={-1}
          aria-hidden="true"
          className={
            "fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 " +
            (deleteFileModal ? "" : "hidden")
          }
        >
          <div className="relative w-full max-w-2xl mx-auto p-4">
            <div className="relative rounded-2xl bg-white shadow-xl dark:bg-gray-900 px-6 py-8">
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white">
                  Eliminar documento
                </h3>
                <button
                  type="button"
                  onClick={() => setDeleteFileModal(false)}
                  className="rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                  aria-label="Cerrar"
                >
                  <svg
                    className="w-6 h-6 text-gray-600 dark:text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <svg
                className="text-gray-400 dark:text-gray-500 w-11 h-11 mb-3.5 mx-auto"
                aria-hidden="true"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="mb-4 text-gray-500 dark:text-gray-300">
                ¿Seguro que desea eliminar este Documento?
              </p>
              <div className="flex justify-center items-center space-x-4">
                <button
                  onClick={() => setDeleteFileModal(false)}
                  data-modal-toggle="deleteModal"
                  type="button"
                  className="py-2 px-3 text-sm font-medium text-gray-500 bg-white rounded-lg border border-gray-200 hover:bg-gray-100 focus:ring-4 focus:outline-none focus:ring-primary-300 hover:text-gray-900 focus:z-10 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:text-white dark:hover:bg-gray-600 dark:focus:ring-gray-600"
                >
                  No, cancelar
                </button>
                <button
                  onClick={(e) => deleteFile(e)}
                  type="submit"
                  className="py-2 px-3 text-sm font-medium text-center text-white bg-red-600 rounded-lg hover:bg-red-700 focus:ring-4 focus:outline-none focus:ring-red-300 dark:bg-red-500 dark:hover:bg-red-600 dark:focus:ring-red-900"
                >
                  Yes, seguro
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
